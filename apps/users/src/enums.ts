export enum CmdCode {
	Processing = 'p',
	Context = 'c',
	Scope = 's',
	Command = 'cm',
	Protocol = 'pr',
	SubOperation = 'su',
}

export enum ExpenseCommand {
	Create = 'cr',
	List = 'list',
	Sum = 'sum',
	Delete = 'del',
}

export enum ServerCommand {
	Create = 'cr',
	List = 'list',
	ListUsers = 'lu',
	Edit = 'e',
	Delete = 'd',
	UpdateUrl = 'ur',
	UpdateName = 'un',
	ListKeys = 'lk',
	CreateKey = 'ck',
	DeleteKey = 'dk',
	Export = 'ex',
	GetKeyFile = 'gkf',
}

export enum VPNUserCommand {
	ApprovePayment = 'ap',
	AssignKey = 'ask',
	Create = 'cr',
	CreateChild = 'cc',
	CreateRWSubscription = 'cws',
	DeleteRWSubscription = 'dws',
	CreateSubscription = 'crs',
	CreateKey = 'crk',
	List = 'list',
	Delete = 'del',
	DeleteSubscription = 'dels',
	DeleteKey = 'delk',
	FindByUsername = 'findus',
	FindByFirstName = 'findfn',
	FindById = 'findid',
	GetById = 'getid',
	GetByTelegramId = 'gettg',
	GetKeyFile = 'gf',
	KeysAdmin = 'ksa',
	KeysUser = 'ksu',
	Update = 'u',
	UpdateNull = 'un',
	Pay = 'pay',
	PayReferral = 'pr',
	PauseKey = 'pk',
	Export = 'ex',
	ExportPayments = 'exp',
	ExportExpenses = 'expe',
	Expand = 'e',
	RequestCreation = 'rc',
	RequestCreationAdmin = 'rca',
	SendMessage = 'sme',
	ShowInstallationGuide = 'sig',
	ShowPaymentGuide = 'spg',
	ShowPaymentIntroGuide = 'spig',
	ShowPayments = 'sp',
	ShowReferralPayments = 'srp',
	ShowLastPayment = 'slp',
	ShowLastPaymentAdmin = 'slpa',
	ShowRefLink = 'srl',
	ShowUnpaid = 'su',
	NotifyUnpaid = 'nu',
	ShowSubLink = 'ssl',
	ShowSubLinkGuide = 'sslg',
	ShowTrial = 'st',
	ShowPlans = 'shpl',
	ShowMenu = 'sm',
	UnassignKey = 'uask',
	UserPay = 'up',
	UserPaid = 'upd',
	UserReferralPay = 'urp',
}

export enum PaymentCommand {
	Approve = 'a',
	Delete = 'de',
	DeleteExec = 'd',
	List = 'l',
	GetById = 'g',
	FindByDate = 'f',
	FindByDateRange = 'fr',
	Sum = 's',
}

export enum PlanCommand {
	Create = 'c',
	List = 'l',
	Delete = 'del',
	Expand = 'e',
	UpdateInit = 'ui',
	Update = 'u',
	UpdateNull = 'un',
}

export enum RemnawavePeerCommand {
	Create = 'cr',
	SelectInbound = 'si',
	UserPeers = 'up',
	List = 'list',
	Download = 'dl',
	Delete = 'del',
	ConfirmDelete = 'cd',
}

export enum CommandScope {
	Users = 'u',
	Expenses = 'e',
	Payments = 'p',
	Plans = 'pl',
	Servers = 's',
	ReferralTransactions = 'rt',
	RemnawavePeers = 'rp',
}

export enum UserRequest {
	Create,
	Update,
	Pay,
	Lookup,
	Get,
	XUI,
	PayReferral,
}

export enum Bank {
	Sberbank = 'Сбербанк',
	T = 'Т-Банк',
	PSB = 'Промсвязьбанк',
	Gazprombank = 'Газпромбанк',
	Alpha = 'Альфа-банк',
	Ozon = 'Ozon Банк',
	Sovcombank = 'Совкомбанк',
	Raiffeisen = 'Райффайзен Банк',
	VTB = 'ВТБ',
	Uralsib = 'Уралсиб',
	// Pochta = 'Почта Банк',
	// Ren = 'Ренессанс Банк'
}

export enum BoolFieldState {
	True = 'true',
	False = 'false',
}

export enum UpdateUserPropsMap {
	username = 'u',
	telegramId = 't',
	telegramLink = 'tl',
	firstName = 'f',
	lastName = 'l',
	price = 'p',
	devices = 'd',
	protocols = 'pr',
	bank = 'b',
	active = 'a',
	free = 'fr',
	muted = 'm',
	payerId = 'pid',
	subLink = 's',
	rwLink = 'rl',
	rwUsername = 'ru',
	languageCode = 'lc',
	referrerId = 'rid',
	password = 'pwd',
}

export enum UpdatePlanPropsMap {
	name = 'n',
	amount = 'a',
	price = 'p',
	months = 'm',
	minCount = 'min',
	maxCount = 'max',
}

export enum ReferralTransactionCommand {
	Delete = 'de',
	List = 'l',
	GetById = 'g',
}

export enum PaymentStatus {
	PENDING = 'PENDING',
	SUCCEEDED = 'SUCCEEDED',
	CANCELLED = 'CANCELLED',
}
