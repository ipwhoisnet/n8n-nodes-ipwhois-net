import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties, Icon } from 'n8n-workflow';

export class IPWhoisApi implements ICredentialType {
	name = 'ipwhoisApi';

	displayName = 'IPWHOIS.net API';

	icon: Icon = 'file:ipwhois.svg';

	documentationUrl = 'https://ipwhois.net/api';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create a free key at https://ipwhois.net/account/api',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: { 'X-API-Key': '={{$credentials.apiKey}}' },
		},
	};

	test: ICredentialTestRequest = {
		request: { baseURL: 'https://ipwhois.net/api/v1', url: '/usage' },
	};
}
