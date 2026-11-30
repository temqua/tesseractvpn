export type SettingType = 'NUMBER' | 'STRING' | 'BOOLEAN';

export interface ISetting {
	key: string;
	value: string;
	type: SettingType;
	updatedAt: string;
}

export interface ISettingRow {
	key: string;
	value: string;
	type: SettingType;
	updatedAt: string;
}

export interface IUserSetting {
	userId: number;
	settingValue?: string | null;
	effectiveValue?: string | null;
	type?: SettingType;
	settings?: Array<{ key: string; value: string; type: SettingType }>;
}

export interface IUserSettingsResponse {
	key: string | null;
	globalValue: string | null;
	type: SettingType | null;
	data: IUserSetting[];
	count: number;
}

export interface IUserSettingRow {
	userId: number;
	settingKey: string;
	overrideLabel: string;
	settingValue: string;
	effectiveValue: string;
	type: SettingType;
}
