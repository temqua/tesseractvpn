import { CmdCode, CommandScope, VPNUserCommand } from '../../enums';
import { dict } from '../../dict';
import { InlineKeyboardMarkup } from './telegram.definitions';

export const getUserKeyboard = (lang = 'ru'): InlineKeyboardMarkup => {
  return {
    inline_keyboard: [
      [
        {
          text: dict.subscription[lang],
          callback_data: JSON.stringify({
            [CmdCode.Scope]: CommandScope.Users,
            [CmdCode.Context]: {
              [CmdCode.Command]: VPNUserCommand.ShowSubLink,
            },
          }),
        },
      ],
      [
        {
          text: dict.pay[lang],
          callback_data: JSON.stringify({
            [CmdCode.Scope]: CommandScope.Users,
            [CmdCode.Context]: {
              [CmdCode.Command]: VPNUserCommand.UserPay,
            },
          }),
        },
      ],
      [
        {
          text: dict.prices[lang],
          callback_data: JSON.stringify({
            [CmdCode.Scope]: CommandScope.Users,
            [CmdCode.Context]: {
              [CmdCode.Command]: VPNUserCommand.ShowPlans,
            },
          }),
        },
      ],
      [
        {
          text: dict.last_payment[lang],
          callback_data: JSON.stringify({
            [CmdCode.Scope]: CommandScope.Users,
            [CmdCode.Context]: {
              [CmdCode.Command]: VPNUserCommand.ShowLastPayment,
            },
          }),
        },
      ],
      [
        {
          text: dict.refLink[lang],
          callback_data: JSON.stringify({
            [CmdCode.Scope]: CommandScope.Users,
            [CmdCode.Context]: {
              [CmdCode.Command]: VPNUserCommand.ShowRefLink,
            },
          }),
        },
      ],

      [
        {
          text: dict.keys[lang],
          callback_data: JSON.stringify({
            [CmdCode.Scope]: CommandScope.Users,
            [CmdCode.Context]: {
              [CmdCode.Command]: VPNUserCommand.KeysUser,
            },
          }),
        },
      ],
    ],
  };
};
