# n8n-nodes-ipwhois-net

An [n8n](https://n8n.io) community node for [IPWHOIS.net](https://ipwhois.net). Use it in workflows to find out where an IP address is, which network owns it, whether it is on the blacklist, and who made a MAC address.

Typical uses: tag sign-ups by country, flag form submissions from hosting networks or VPNs, check a server IP against the blacklist every morning, add vendor names to a list of network devices.

## Install

In n8n: *Settings, Community Nodes, Install*, then enter `n8n-nodes-ipwhois-net`.

Self-hosted with npm: `npm install n8n-nodes-ipwhois-net` in your n8n custom folder, then restart n8n.

## Operations

| Operation | Key | Output |
|---|---|---|
| Look Up IP or Domain | no | network, AS number, location, network type and blacklist status of an IP, or of the server behind a domain |
| My IP | no | public IP, network and location of the machine n8n runs on |
| IP Details | yes | everything about one address: location, time zone, network, connection type, security flags |
| Blacklist Status | yes | `listed: true` or `false` |
| MAC Vendor | yes | vendor, block and device type of a MAC address or OUI |
| ASN | yes | who runs an AS number, its countries and how many IP ranges it holds |
| Key Usage | yes | plan and quota of your key |

The node can also be used as a tool by n8n AI agents.

## Credentials

The two lookups marked "no" work without any setup: 200 a day from your server's IP. For the rest, and for 1,000 lookups a day, create a free key at [ipwhois.net/account/api](https://ipwhois.net/account/api) and add it as an *IPWHOIS.net API* credential.

## Compatibility

Built for n8n 1.x (n8n-workflow 3 API). No runtime dependencies.

## License

MIT
