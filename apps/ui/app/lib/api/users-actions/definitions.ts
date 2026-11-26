import { IListParams } from '../../definitions.global';
import { OrderDirection } from '../../enums';

export interface IUserAction {
	id: number;
	userId: number;
	command: string | null;
	action: string | null;
	createdAt: string;
}

export interface IUserActionDTO extends IUserAction {
	user: {
		id: number;
		username: string;
	};
}

export interface IUserActionUI extends IUserAction {
	username: string;
}

export interface IUsersActionsListParams extends IListParams {
	id?: string;
	userId?: string;
	username?: string;
	command?: string;
	action?: string;
	from?: string;
	to?: string;
	orderBy?: string;
	orderDirection?: OrderDirection;
}

export interface ICreateUserActionDto {
	command: string;
	action?: string;
}

export type IUpdateUserActionDto = Partial<ICreateUserActionDto>;
