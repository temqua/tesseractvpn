import { PaymentStatus } from '@prisma/client';
import { addMonths } from 'date-fns';
import { PaymentsService } from './payments.service';
import { WebhookEventEnum } from './yookassa.definitions';

const NOW = new Date('2026-12-12T12:00:00.000Z');

const buildService = (
  overrides: {
    user?: Record<string, unknown>;
    plan?: Record<string, unknown>;
  } = {},
) => {
  const repository = {
    create: jest.fn((dto: Record<string, unknown>) => ({
      id: 'payment-1',
      ...dto,
    })),
    findOne: jest.fn(),
    cancelPendingYookassaByUserId: jest.fn(() => ({ count: 0 })),
    cancelIfPending: jest.fn(() => Promise.resolve({ count: 1 })),
    setYookassaPaymentId: jest.fn(() => ({})),
    saveYookassaNotification: jest.fn(() => Promise.resolve({})),
  };
  const usersService = {
    findOne: jest.fn(() => overrides.user),
  };
  const plansService = {
    findOne: jest.fn(
      () =>
        overrides.plan ?? {
          id: 1,
          amount: 100,
          months: 1,
        },
    ),
  };
  const telegramBotService = {
    editMessageText: jest.fn(() => true),
    sendMessage: jest.fn(() => true),
  };
  const yookassaClient = {
    getPayment: jest.fn(),
    checkout: jest.fn(() => ({
      id: 'yookassa-1',
      confirmation: { confirmation_url: 'https://yookassa.test/pay' },
    })),
  };
  const userSettingsService = {
    getValue: jest.fn(() => 'true'),
  };

  const service = new PaymentsService(
    repository as never,
    usersService as never,
    plansService as never,
    {} as never,
    {} as never,
    {} as never,
    telegramBotService as never,
    yookassaClient as never,
    userSettingsService as never,
  );

  return {
    service,
    repository,
    usersService,
    plansService,
    telegramBotService,
    yookassaClient,
    userSettingsService,
  };
};

describe('PaymentsService.init', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('ignores a pending payment with a future expiration date', async () => {
    const { service, repository } = buildService({
      user: {
        id: 1,
        payments: [
          {
            status: PaymentStatus.PENDING,
            expiresOn: addMonths(NOW, 1).toISOString(),
          },
          {
            status: PaymentStatus.SUCCEEDED,
            expiresOn: addMonths(NOW, -1).toISOString(),
          },
        ],
      },
    });

    await service.init({ userId: 1, planId: 1 });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        expiresOn: addMonths(NOW, 1).toISOString(),
      }),
    );
  });

  it('extends the subscription from the last succeeded payment', async () => {
    const { service, repository } = buildService({
      user: {
        id: 1,
        payments: [
          {
            status: PaymentStatus.PENDING,
            expiresOn: addMonths(NOW, 5).toISOString(),
          },
          {
            status: PaymentStatus.SUCCEEDED,
            expiresOn: addMonths(NOW, 2).toISOString(),
          },
        ],
      },
    });

    await service.init({ userId: 1, planId: 1 });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        expiresOn: addMonths(NOW, 3).toISOString(),
      }),
    );
  });

  it('starts from now when there are no succeeded payments', async () => {
    const { service, repository } = buildService({
      user: {
        id: 1,
        payments: [
          {
            status: PaymentStatus.PENDING,
            expiresOn: addMonths(NOW, 5).toISOString(),
          },
        ],
      },
    });

    await service.init({ userId: 1, planId: 1 });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        expiresOn: addMonths(NOW, 1).toISOString(),
      }),
    );
  });
});

describe('PaymentsService.handleHook', () => {
  it('cancels the payment on a payment.canceled webhook', () => {
    const { service, repository } = buildService();

    service.handleHook({
      type: 'notification',
      event: WebhookEventEnum.PaymentCanceled,
      object: {
        metadata: { id: 'payment-1' },
      },
    } as never);

    expect(repository.cancelIfPending).toHaveBeenCalledWith('payment-1');
  });
});

describe('PaymentsService.launch', () => {
  it('cancels previous pending yookassa payments before creating a new one', async () => {
    const { service, repository } = buildService({
      user: { id: 1, telegramId: '123', languageCode: 'ru' },
    });
    repository.findOne.mockResolvedValue({
      id: 'payment-1',
      amount: 100,
      user: { id: 1 },
    });
    const initSpy = jest
      .spyOn(service, 'init')
      .mockResolvedValue({ id: 'payment-1' } as never);

    await service.launch({ userId: 1, planId: 1, messageId: 10 });

    expect(repository.cancelPendingYookassaByUserId).toHaveBeenCalledWith(1);
    expect(
      repository.cancelPendingYookassaByUserId.mock.invocationCallOrder[0],
    ).toBeLessThan(initSpy.mock.invocationCallOrder[0]);
  });
});
