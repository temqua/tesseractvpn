export interface SendMessageBody extends SendMessageOptions {
  business_connection_id?: string;
  chat_id: ChatId;
  direct_messages_topic_id?: number;
  text: string;
  allow_paid_broadcast?: boolean;
  message_effect_id?: string;
  ephemeral_message_parameters?: object;
  suggested_post_parameters?: object;
}

export interface SendMessageOptions extends SendBasicOptions {
  parse_mode?: ParseMode | undefined;
  disable_web_page_preview?: boolean | undefined;
  entities?: MessageEntity[] | undefined;
}

export interface SendBasicOptions {
  message_thread_id?: number | undefined;
  disable_notification?: boolean | undefined;
  reply_to_message_id?: number | undefined;
  reply_markup?:
    | InlineKeyboardMarkup
    | ReplyKeyboardMarkup
    | ReplyKeyboardRemove
    | ForceReply
    | undefined;
  protect_content?: boolean | undefined;
  reply_parameters?: ReplyParameters;
  allow_sending_without_reply?: boolean | undefined;
  link_preview_options?: LinkPreviewOptions;
}

export type SendMessageParams = Partial<
  Omit<SendMessageBody, 'chat_id' | 'text'>
>;

export interface InlineKeyboardMarkup {
  inline_keyboard: InlineKeyboardButton[][];
}

interface ReplyKeyboardMarkup {
  keyboard: KeyboardButton[][];
  is_persistent?: boolean | undefined;
  resize_keyboard?: boolean | undefined;
  one_time_keyboard?: boolean | undefined;
  input_field_placeholder?: string | undefined;
  selective?: boolean | undefined;
}

interface KeyboardButton {
  text: string;
  request_user?: KeyboardButtonRequestUser | undefined;
  request_chat?: KeyboardButtonRequestChat | undefined;
  request_contact?: boolean | undefined;
  request_location?: boolean | undefined;
  request_poll?: KeyboardButtonPollType;
  web_app?: WebAppInfo;
}

interface KeyboardButtonRequestUser {
  request_id: number;
  user_is_bot?: boolean | undefined;
  user_is_premium?: boolean | undefined;
}

interface WebAppInfo {
  url: string;
}

interface KeyboardButtonRequestChat {
  request_id: number;
  chat_is_channel: boolean;
  chat_is_forum?: boolean | undefined;
  chat_has_username?: boolean | undefined;
  chat_is_created?: boolean | undefined;
  user_administrator_rights?: boolean | undefined;
  bot_administrator_rights?: boolean | undefined;
  bot_is_member?: boolean | undefined;
}

interface KeyboardButtonPollType {
  type: PollType;
}

type PollType = 'regular' | 'quiz';

interface ReplyKeyboardRemove {
  remove_keyboard: boolean;
  selective?: boolean | undefined;
}

interface ForceReply {
  force_reply: boolean;
  input_field_placeholder?: string | undefined;
  selective?: boolean | undefined;
}

export interface InlineKeyboardButton {
  text: string;
  url?: string | undefined;
  callback_data?: string | undefined;
  web_app?: WebAppInfo;
  login_url?: LoginUrl | undefined;
  switch_inline_query?: string | undefined;
  switch_inline_query_current_chat?: string | undefined;
  switch_inline_query_chosen_chat?: SwitchInlineQueryChosenChat | undefined;
  copy_text?: CopyTextButton | undefined;
  callback_game?: CallbackGame | undefined;
  pay?: boolean | undefined;
}

interface LoginUrl {
  url: string;
  forward_text?: string | undefined;
  bot_username?: string | undefined;
  request_write_access?: boolean | undefined;
}

interface CopyTextButton {
  text: string;
}

type CallbackGame = object;

interface SwitchInlineQueryChosenChat {
  query: string;
  allow_user_chats?: boolean | undefined;
  allow_bot_chats?: boolean | undefined;
  allow_group_chats?: boolean | undefined;
  allow_channel_chats?: boolean | undefined;
}

export interface EditMessageTextOptions extends EditMessageCaptionOptions {
  parse_mode?: ParseMode | undefined;
  disable_web_page_preview?: boolean | undefined;
  text: string;
}

interface EditMessageCaptionOptions extends EditMessageReplyMarkupOptions {
  reply_markup?: InlineKeyboardMarkup | undefined;
  parse_mode?: ParseMode | undefined;
  caption_entities?: MessageEntity[] | undefined;
}

interface EditMessageReplyMarkupOptions {
  chat_id?: ChatId | undefined;
  message_id?: number | undefined;
  inline_message_id?: string | undefined;
}

export type ChatId = number | string;

export type ParseMode = 'Markdown' | 'MarkdownV2' | 'HTML';

interface MessageEntity {
  type: MessageEntityType;
  offset: number;
  length: number;
  url?: string | undefined;
  user?: TelegramUser | undefined;
  language?: string | undefined;
  custom_emoji_id?: string | undefined;
}

type MessageEntityType =
  | 'mention'
  | 'hashtag'
  | 'cashtag'
  | 'bot_command'
  | 'url'
  | 'email'
  | 'phone_number'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'pre'
  | 'text_link'
  | 'text_mention'
  | 'spoiler'
  | 'custom_emoji';

interface LinkPreviewOptions {
  is_disabled?: boolean;
  url?: string;
  prefer_small_media?: boolean;
  prefer_large_media?: boolean;
  show_above_text?: boolean;
}

interface ReplyParameters {
  message_id: number;
  chat_id?: ChatId;
  allow_sending_without_reply?: boolean;
  quote?: string;
  quote_parse_mode?: ParseMode;
  quote_entities?: MessageEntity[];
  quote_position?: number;
}

interface TelegramUser {
  id: number;
  is_bot: boolean;
  first_name: string;
  last_name?: string | undefined;
  username?: string | undefined;
  language_code?: string | undefined;
}
