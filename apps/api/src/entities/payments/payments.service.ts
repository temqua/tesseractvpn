import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentsRepository } from './payments.repository';

import { addDays, addMonths } from 'date-fns';
import env from '../../env';
import { exportToSheet, formatDate } from '../../utils';
import { PlansService } from '../plans/plans.service';
import { UsersService } from '../users/users.service';
import { PaymentInitDto } from './dto/init-payment.dto';
import { PaymentListDto } from './dto/list-dto';
import { IYooKassaWebHook, WebhookEventEnum } from './yookassa.definitions';
import { NalogService } from '../nalog/nalog.service';
import { RemnawaveService } from '../remnawave/remnawave.service';
import { TelegramBotService } from '../telegram/telegram.bot.service';
import { dict } from '../../dict';
import { PaymentStatus } from '@prisma/client';
import { IChildResult, IPaymentProcessResultDto } from './payments.types';
import { IPaymentProcessDto } from './dto/process-payment.dto';
import { YookassaClient } from './yookassa.client';
import { UserSettingsService } from '../user-settings/user-settings.service';
import { StartPaymentDto } from './dto/start-payment.dto';
import { CmdCode, VPNUserCommand } from '../../enums';
import { getUserKeyboard } from '../telegram/telegram.buttons';
import { TelegramPaymentsService } from '../telegram/telegram.payments.service';
const YOOKASSA_ENABLED_SETTING = 'yookassaEnabled';
const YOOKASSA_USE_TEST = 'useYookassaTest';
@Injectable()
export class PaymentsService {
  constructor(
    private repository: PaymentsRepository,
    private usersService: UsersService,
    private plansService: PlansService,
    private nalogService: NalogService,
    private remnawaveService: RemnawaveService,
    private telegramPaymentsService: TelegramPaymentsService,
    private telegramBotService: TelegramBotService,
    private yookassaClient: YookassaClient,
    private userSettingsService: UserSettingsService,
  ) {}

  private readonly logger = new Logger(PaymentsService.name);

  async create(createPaymentDto: CreatePaymentDto) {
    return await this.repository.create(createPaymentDto);
  }

  async findAll(dto?: PaymentListDto) {
    // if (dto?.userId) {
    //   return await this.repository.getAllByUserId(Number(dto.userId));
    // }
    // if (dto?.from && dto?.to) {
    //   return await this.repository.getByDateRange(
    //     parse(dto.from, 'yyyy-MM-dd', new Date()),
    //     parse(dto.to, 'yyyy-MM-dd', new Date()),
    //   );
    // }
    if (dto?.sheet === 'true') {
      return await this.repository.getAllForSheet();
    }
    return await this.repository.findAll(dto);
  }

  async findOne(id: string) {
    const payment = await this.repository.findOne(id);
    if (!payment) {
      throw new NotFoundException(`Payment with id ${id} not found`);
    }
    return payment;
  }

  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    return await this.repository.update(id, updatePaymentDto);
  }

  async remove(id: string) {
    return await this.repository.remove(id);
  }

  async sum() {
    return await this.repository.sum();
  }

  async export() {
    const paymentsData = await this.repository.getAllForSheet();
    const preparedPaymentsData = paymentsData.map((row) => {
      return [
        row.id ?? '',
        row.user.username ?? '',
        row.user.firstName ?? '',
        row.user.lastName ?? '',
        row.amount ?? 0,
        row.paymentDate
          ? new Date(row.paymentDate).toLocaleString('ru-RU', {
              timeZone: 'UTC',
            })
          : '',
        row.expiresOn
          ? new Date(row.expiresOn).toLocaleString('ru-RU', { timeZone: 'UTC' })
          : '',
        row.monthsCount ?? 0,
        row.plan?.name ?? '',
        row.parentPaymentId ?? '',
      ];
    });
    return await exportToSheet(
      env.SHEET_ID,
      'Payments!A2',
      preparedPaymentsData,
    );
  }

  handleHook(dto: IYooKassaWebHook, test = false) {
    if (env.LOG_HOOKS) {
      this.logger.log(dto);
    }

    this.repository.saveYookassaNotification(dto).catch((err) => {
      this.logger.error(
        `Error saving yookassa notification ${dto.object?.id}: ${err}`,
      );
    });

    const paymentId = dto.object.metadata?.id;
    if (dto.event === WebhookEventEnum.PaymentCanceled && paymentId) {
      this.repository.cancelIfPending(paymentId).catch((err) => {
        this.logger.error(
          `Error cancelling yookassa payment ${paymentId}: ${err}`,
        );
      });
    }

    if (dto.event === WebhookEventEnum.PaymentSucceeded) {
      if (!paymentId) {
        throw new InternalServerErrorException(
          `No data in dto.object.metadata.id. Actual value: ${dto.object.metadata?.id}`,
        );
      }
      try {
        this.approve(paymentId, true)
          .then((approved) => {
            if (approved && !test) {
              this.process(paymentId, {
                nalog:
                  !test && !dto.object.test && env.APP_ENV === 'production',
                dependants: true,
              });
            }
          })
          .catch((err) => {
            this.logger.error(
              `Error in yookassa hook ${err}. dto: ${JSON.stringify(dto)}`,
            );
          });
      } catch (err) {
        this.logger.error(
          `Error in yookassa hook ${err}. dto: ${JSON.stringify(dto)}`,
        );
      }
    }
    return {};
  }

  async init(dto: PaymentInitDto) {
    const [user, plan] = await Promise.all([
      this.usersService.findOne(Number(dto.userId)),
      this.plansService.findOne(Number(dto.planId)),
    ]);
    let startPoint = new Date();
    if (user?.payments?.length) {
      const succeededPayments = user.payments.filter(
        (payment) => payment.status === PaymentStatus.SUCCEEDED,
      );
      if (succeededPayments.length) {
        const lastPaidPayment = succeededPayments[0];
        if (lastPaidPayment.expiresOn) {
          const expiresOnLastPayment = new Date(lastPaidPayment.expiresOn);
          if (expiresOnLastPayment > new Date()) {
            startPoint = expiresOnLastPayment;
          }
        }
      }
    }
    const calculated = addMonths(startPoint, plan.months);
    return await this.repository.create({
      amount: plan.amount,
      monthsCount: plan.months,
      planId: plan.id,
      userId: dto.userId,
      expiresOn: calculated.toISOString(),
    });
  }

  async approve(id: string | null, notify = true) {
    if (!id) {
      return;
    }
    const payment = await this.repository.findOne(id);
    if (!payment) {
      throw new NotFoundException(`Payment with id ${id} not found`);
    }

    const result = await this.repository.approve(id);
    if (!notify) {
      return result;
    }
    if (result) {
      const successMessage = `Платёж ${payment.id} количеством ${payment.amount} рублей на ${payment.monthsCount} месяцев был успешно подтверждён для пользователя ${payment.user.username}.
Новая дата истечения срока ${payment.expiresOn ? formatDate(payment.expiresOn) : 'null'}.`;
      this.logger.log(successMessage);
      await this.telegramPaymentsService.sendMessage(successMessage);
      this.telegramPaymentsService.sendMessage(
        `ID платежа: \`${payment.id.replace(/[-.*#_]/g, (match) => `\\${match}`)}\``,
        {
          parse_mode: 'MarkdownV2',
        },
      );
    } else {
      this.telegramPaymentsService.sendMessage(`Платёж ${id} не подтверждён!`);
    }
    return result;
  }

  async process(
    id: string,
    params: IPaymentProcessDto,
  ): Promise<IPaymentProcessResultDto> {
    const payment = await this.repository.findOne(id);

    if (!payment) {
      throw new NotFoundException(`Payment with id ${id} not found`);
    }
    if (payment.status !== PaymentStatus.SUCCEEDED) {
      throw new InternalServerErrorException('Payment is not succeeded');
    }
    const dependants: IChildResult[] = [];
    let nalog = false;
    let notified = false;
    let renewed = false;
    let active = payment.user.active;
    const isLocal = env.APP_ENV === 'local';
    if (!payment.user.active) {
      try {
        const result = await this.usersService.update(payment.user.id, {
          active: true,
        });
        active = result.active;
        if (!result) {
          this.telegramPaymentsService.sendMessage(
            `Ошибка при активации юзера ${payment.user.username}. Не вернулся результат из this.usersService.update`,
          );
        } else if (!result.active) {
          this.telegramPaymentsService.sendMessage(
            `Ошибка при активации юзера ${payment.user.username}. Вернулся result.active false`,
          );
        }
      } catch (err) {
        this.telegramPaymentsService.sendMessage(
          `Ошибка при активации юзера ${payment.user.username} ${err}`,
        );
      }
    }

    if (payment.user.telegramId) {
      const lang = payment.user.languageCode || 'ru';
      const messg = params.referral
        ? dict.referral_payment_processed[lang]
        : dict.payment_processed[lang](payment.amount);
      try {
        notified = await this.telegramBotService.sendMessage(messg, {
          chat_id: Number(payment.user.telegramId),
          reply_markup: getUserKeyboard(lang),
        });
      } catch (err) {
        this.logger.error(`${err}`);
      }
    }
    if (payment.user.rwId && !isLocal) {
      try {
        const result = await this.remnawaveService.updateUser({
          id: payment.user.rwId,
          expireAt: addDays(
            new Date(payment.expiresOn as Date),
            1,
          ).toISOString(),
        });
        renewed = Boolean(result);
      } catch (err) {
        const ms = `Request to remnawave failed ${err}`;
        this.logger.error(ms);
        this.telegramPaymentsService.sendMessage(ms);
      }
    }
    if (params.nalog && !isLocal) {
      const succeededNotifications = payment.yookassaNotifications.filter(
        ({ event, status }) =>
          event === WebhookEventEnum.PaymentSucceeded && status === 'succeeded',
      );

      if (succeededNotifications.length > 1) {
        const errMessage = `Найдено несколько успешных уведомлений ЮKassa для платежа ${payment.id}. Налог не добавлен`;
        this.logger.error(errMessage);
        this.telegramPaymentsService.sendMessage(errMessage);
      } else {
        const amount =
          succeededNotifications[0]?.incomeAmount ?? payment.amount;
        nalog = await this.addPaymentNalog(
          payment.id,
          payment.user.username,
          Number(amount),
        );
      }
    }
    if (params.dependants) {
      for (const dep of payment.user.dependants.filter((u) => u.active)) {
        const current: IChildResult = {
          userId: dep.id,
          username: dep.username,
          active: dep.active,
          renewed: false,
          created: false,
        };
        const childResult = await this.create({
          userId: dep.id,
          amount: 0,
          monthsCount: payment.monthsCount,
          expiresOn: payment.expiresOn?.toISOString() ?? null,
          planId: payment.plan?.id ?? null,
          parentPaymentId: payment.id,
          status: PaymentStatus.SUCCEEDED,
        });
        current.created = Boolean(childResult.id);

        if (!childResult.id) {
          const errMessage = `По непредвиденным обстоятельствам платеж для дочернего пользователя ${dep.username} не был создан`;
          this.logger.error(errMessage);
          this.telegramPaymentsService.sendMessage(errMessage);
          dependants.push(current);
          continue;
        }
        const successMessage = `Платёж на ${payment.monthsCount} месяцев был успешно обработан для пользователя ${dep.username} (${dep.id}) дочернего от ${payment.user.username} (${payment.user.id}). 
Новая дата истечения срока ${formatDate(payment.expiresOn as Date)}`;
        this.logger.log(successMessage);
        await this.telegramPaymentsService.sendMessage(successMessage);
        this.telegramPaymentsService.sendMessage(
          `ID платежа: \`${childResult.id.replace(/[-.*#_]/g, (match) => `\\${match}`)}\``,
          {
            parse_mode: 'MarkdownV2',
          },
        );
        if (!dep.active) {
          try {
            const childUpdateResult = await this.usersService.update(dep.id, {
              active: true,
            });
            current.active = Boolean(childUpdateResult.active);
          } catch (err) {
            this.telegramPaymentsService.sendMessage(
              `Ошибка при активации юзера ${childResult.user.username} ${err}`,
            );
          }
        }

        if (dep.rwId && !isLocal) {
          try {
            const newDate = addDays(childResult.expiresOn as Date, 1);
            const result = await this.remnawaveService.updateUser({
              id: dep.rwId,
              expireAt: newDate.toISOString(),
            });
            current.renewed = result.response.expireAt == newDate.toISOString();
          } catch (err) {
            current.renewed = false;
            const ms = `Request to remnawave failed ${err}`;
            this.logger.error(ms);
            this.telegramPaymentsService.sendMessage(ms);
          }
        }
        dependants.push(current);
      }
    }
    return {
      nalog,
      active,
      dependants,
      notified,
      renewed,
    };
  }

  async addPaymentNalog(id: string, username: string, amount: number) {
    let success = false;
    try {
      const token = await this.nalogService.auth();
      const paymentId = await this.nalogService.addNalog(token, amount, id);
      if (!paymentId) {
        const errMessage = `Ошибка! При добавлении налога за пользователя ${username} не получен ID операции`;
        this.logger.error(errMessage);
        this.telegramPaymentsService.sendMessage(errMessage);
      } else {
        const successMessage = `Налог успешно добавлен за пользователя ${username}. ID: ${paymentId}`;
        this.logger.log(successMessage);
        this.telegramPaymentsService.sendMessage(successMessage);
        success = true;
      }
    } catch (err) {
      const errMessage = `Ошибка при добавлении налога для пользователя ${username}: ${err}`;
      this.logger.error(errMessage);
      this.telegramPaymentsService.sendMessage(errMessage);
    }
    return success;
  }

  async checkout(id: string) {
    const payment = await this.findOne(id);
    const useYookassaTestSetting = await this.userSettingsService.getValue(
      payment.user.id,
      YOOKASSA_USE_TEST,
    );
    const useTestYookassa = useYookassaTestSetting === 'true';
    return await this.yookassaClient.checkout(
      payment.amount,
      payment.id,
      env.APP_ENV !== 'production' || useTestYookassa,
    );
  }

  async launch(dto: StartPaymentDto) {
    const user = await this.usersService.findOne(dto.userId);
    if (!user?.telegramId) {
      throw new NotFoundException(`Telegram user ${dto.userId} not found`);
    }

    const lang = user.languageCode === 'en' ? 'en' : 'ru';
    const yookassaEnabledSetting = await this.userSettingsService.getValue(
      dto.userId,
      YOOKASSA_ENABLED_SETTING,
    );
    const isYookassaEnabled = yookassaEnabledSetting === 'true';
    if (isYookassaEnabled) {
      await this.repository.cancelPendingYookassaByUserId(dto.userId);
    }

    const payment = await this.init({ userId: dto.userId, planId: dto.planId });
    if (isYookassaEnabled) {
      const response = await this.checkout(payment.id);
      if (typeof response.id === 'string') {
        await this.repository.setYookassaPaymentId(payment.id, response.id);
      }

      const confirmationUrl = response.confirmation?.confirmation_url;
      if (!confirmationUrl) {
        throw new InternalServerErrorException(
          'YooKassa response has no confirmation_url',
        );
      }
      const sent = await this.telegramBotService.editMessageText(
        user.telegramId,
        dto.messageId,
        dict.payment_yookassa[lang],
        {
          inline_keyboard: [
            [
              {
                text: dict.pay[lang],
                url: confirmationUrl,
              },
            ],
          ],
        },
      );
      if (!sent) {
        throw new InternalServerErrorException(
          'Failed to send YooKassa checkout link to Telegram user',
        );
      }
      return { success: true };
    }

    const shortId = payment.id.slice(0, 8);
    const paidCallback = JSON.stringify({
      [CmdCode.Scope]: 'u',
      [CmdCode.Context]: {
        [CmdCode.Command]: VPNUserCommand.UserPaid,
        id: String(user.id),
        pid: shortId,
      },
      [CmdCode.Processing]: 1,
    });
    const manualMessage = `${env.PAYMENT_CARDS}\n${dict.click_to_confirm_payment[lang]}`;
    const sent = await this.telegramBotService.editMessageText(
      user.telegramId,
      dto.messageId,
      manualMessage,
      {
        inline_keyboard: [
          [
            {
              text: dict.paid[lang],
              callback_data: paidCallback,
            },
          ],
        ],
      },
      'MarkdownV2',
    );
    if (!sent) {
      throw new InternalServerErrorException(
        'Failed to send manual payment instructions to Telegram user',
      );
    }
    return { success: true };
  }

  async findPendingManualByShortId(shortId: string) {
    if (!/^[0-9a-f]{8}$/i.test(shortId)) {
      throw new BadRequestException('Invalid payment ID prefix');
    }
    const payments = await this.repository.findPendingManualByIdPrefix(shortId);
    if (!payments.length) {
      throw new NotFoundException(
        `Pending manual payment ${shortId} not found`,
      );
    }
    if (payments.length > 1) {
      throw new BadRequestException(
        `Payment ID prefix ${shortId} is ambiguous`,
      );
    }
    return payments[0];
  }
}
