import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const API = 'https://ipwhois.net/api/v1';
const LOOKUP = 'https://ipwhois.net/api/ext/v1/lookup.php';

/** Operations that work without a key. Every other one needs the credential. */
const KEYLESS = ['lookup', 'myIp'];

export class IPWhois implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'IPWHOIS.net',
		name: 'ipwhois',
		icon: 'file:ipwhois.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Look up IP addresses, domains and MAC addresses with IPWHOIS.net',
		defaults: { name: 'IPWHOIS.net' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'ipwhoisApi', required: false }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				default: 'lookup',
				options: [
					{
						name: 'Look Up IP or Domain',
						value: 'lookup',
						action: 'Look up an IP address or domain',
						description: 'Network, location and blacklist status of an IP, or of the server behind a domain. No key needed.',
					},
					{
						name: 'My IP',
						value: 'myIp',
						action: 'Get the public IP of this n8n instance',
						description: 'Public IP, network and location of the machine n8n runs on. No key needed.',
					},
					{
						name: 'IP Details',
						value: 'ip',
						action: 'Get full details of an IP address',
						description: 'Location, time zone, network, connection type and security flags',
					},
					{
						name: 'Blacklist Status',
						value: 'blacklist',
						action: 'Check whether an IP address is blacklisted',
					},
					{
						name: 'MAC Vendor',
						value: 'mac',
						action: 'Look up the vendor of a MAC address',
					},
					{
						name: 'ASN',
						value: 'asn',
						action: 'Look up an AS number',
						description: 'Who runs an autonomous system, its countries and how many IP ranges it holds',
					},
					{
						name: 'Key Usage',
						value: 'usage',
						action: 'Get the plan and quota of the API key',
					},
				],
			},
			{
				displayName: 'IP or Domain',
				name: 'query',
				type: 'string',
				default: '',
				required: true,
				placeholder: '8.8.8.8 or example.com',
				description: 'IPv4 or IPv6 address, domain name or URL',
				displayOptions: { show: { operation: ['lookup'] } },
			},
			{
				displayName: 'IP Address',
				name: 'ip',
				type: 'string',
				default: '',
				required: true,
				placeholder: '8.8.8.8',
				displayOptions: { show: { operation: ['ip', 'blacklist'] } },
			},
			{
				displayName: 'AS Number',
				name: 'asn',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'AS15169',
				displayOptions: { show: { operation: ['asn'] } },
			},
			{
				displayName: 'MAC Address',
				name: 'mac',
				type: 'string',
				default: '',
				required: true,
				placeholder: '00:1A:2B:3C:4D:5E',
				description: 'Full MAC address or OUI prefix',
				displayOptions: { show: { operation: ['mac'] } },
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			const operation = this.getNodeParameter('operation', i) as string;
			try {
				const req: IHttpRequestOptions = {
					method: 'GET',
					url: '',
					json: true,
					headers: { 'User-Agent': 'n8n-nodes-ipwhois-net/1.0.0' },
				};
				if (operation === 'lookup') {
					const query = String(this.getNodeParameter('query', i)).trim();
					if (!query) throw new NodeOperationError(this.getNode(), 'Enter an IP address, a domain or a URL.', { itemIndex: i });
					req.url = LOOKUP;
					req.headers!['X-Lookup-Host'] = query;
				} else if (operation === 'myIp') {
					req.url = LOOKUP + '?self=1';
				} else if (operation === 'ip' || operation === 'blacklist') {
					const ip = encodeURIComponent(String(this.getNodeParameter('ip', i)).trim());
					req.url = `${API}/${operation}/${ip}`;
				} else if (operation === 'mac') {
					req.url = `${API}/mac/${encodeURIComponent(String(this.getNodeParameter('mac', i)).trim())}`;
				} else if (operation === 'asn') {
					const asn = String(this.getNodeParameter('asn', i)).trim().replace(/^AS/i, '');
					req.url = `${API}/asn/${encodeURIComponent(asn)}`;
				} else {
					req.url = `${API}/usage`;
				}

				const hasKey = await this.getCredentials('ipwhoisApi', i).then(
					(c) => Boolean(c && c.apiKey),
					() => false,
				);
				if (!hasKey && !KEYLESS.includes(operation)) {
					throw new NodeOperationError(
						this.getNode(),
						'This operation needs an IPWHOIS.net API key. Create a free one at https://ipwhois.net/account/api and add it as a credential.',
						{ itemIndex: i },
					);
				}
				const body = (hasKey
					? await this.helpers.httpRequestWithAuthentication.call(this, 'ipwhoisApi', req)
					: await this.helpers.httpRequest(req)) as IDataObject;

				let data: IDataObject = body;
				if (operation === 'lookup') {
					const host = (body.host ?? {}) as IDataObject;
					const err = host.error as IDataObject | undefined;
					if (err) throw new NodeOperationError(this.getNode(), String(err.message ?? 'No result.'), { itemIndex: i });
					data = host;
				} else if (operation === 'myIp') {
					data = (body.self ?? {}) as IDataObject;
				}
				out.push({ json: data, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				if (error instanceof NodeOperationError) throw error;
				throw new NodeApiError(this.getNode(), error as never, { itemIndex: i });
			}
		}
		return [out];
	}
}
