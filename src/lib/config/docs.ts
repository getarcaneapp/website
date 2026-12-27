export const mainNavItems = [
	{ href: '/docs', label: 'Docs' },
	{ href: '/blog', label: 'Blog' },
	{ href: '/generator', label: 'Instance Generator' },
	{ href: '/community', label: 'Community' }
];

export const DISCORD_URL = 'https://discord.gg/WyXYpdyV3Z';
export const GITHUB_REPO = 'getarcaneapp/arcane';
export const DEMO_URL = 'https://demo.getarcane.app';

type SidebarLink = string | { slug: string; label: string };
type SidebarGroup = { label: string; collapsed?: boolean; items: SidebarItem[] };
type SidebarItem = SidebarLink | SidebarGroup | { label: string; link: string; attrs?: Record<string, string> };

const doc = (path: string, label?: string): SidebarLink => (label ? { slug: `docs/${path}`, label } : `docs/${path}`);

const parent = (label: string, path: string, children: SidebarLink[]): SidebarGroup => ({
	label,
	collapsed: true,
	items: [doc(path, 'Overview'), ...children]
});

export const docSections: { label: string; items: SidebarItem[] }[] = [
	{
		label: 'Get Started',
		items: [
			doc('get-started/installation'),
			doc('get-started/lxc-container'),
			doc('get-started/dashboard'),
			doc('get-started/migrate-v3'),
			doc('get-started/preview-builds'),
			doc('get-started/downgrading')
		]
	},
	{
		label: 'Managing Docker',
		items: [
			parent('Projects', 'docker/projects', [doc('docker/git-sync'), doc('docker/gitops-hooks')]),
			doc('docker/containers'),
			doc('docker/images'),
			doc('docker/image-builds'),
			doc('docker/volumes'),
			doc('docker/networks'),
			doc('docker/backups'),
			doc('docker/auto-updates'),
			parent('Templates', 'docker/templates', [doc('docker/template-registries')]),
			doc('docker/variables'),
			doc('docker/activity')
		]
	},
	{
		label: 'Podman',
		items: [
			doc('podman/setup'),
			doc('podman/overview'),
			doc('podman/pods'),
			doc('podman/quadlets'),
			doc('podman/kube'),
			doc('podman/secrets'),
			doc('podman/auto-update')
		]
	},
	{
		label: 'Remote Hosts & Swarm',
		items: [
			doc('remote/agents'),
			parent('Docker Swarm', 'remote/swarm', [
				doc('remote/swarm-cluster', 'Cluster'),
				doc('remote/swarm-workloads', 'Workloads'),
				doc('remote/swarm-nodes-agents', 'Nodes & Agents'),
				doc('remote/swarm-configs-secrets', 'Configs & Secrets')
			])
		]
	},
	{
		label: 'Plugins',
		items: [
			doc('plugins', 'Overview'),
			doc('plugins/install'),
			doc('plugins/registries'),
			doc('plugins/configure'),
			doc('plugins/access'),
			doc('plugins/auto-login'),
			{
				label: 'Build Plugins',
				items: [
					doc('plugins/build'),
					doc('plugins/examples', 'Example plugins'),
					doc('plugins/ui'),
					doc('plugins/hooks'),
					doc('plugins/permissions'),
					doc('plugins/api')
				]
			}
		]
	},
	{
		label: 'Users & Access',
		items: [
			doc('access/sso'),
			doc('access/scim'),
			doc('access/passkeys'),
			doc('access/roles'),
			doc('access/federated-credentials'),
			doc('access/account-recovery')
		]
	},
	{
		label: 'Settings & Integrations',
		items: [
			doc('settings/appearance'),
			doc('settings/notifications'),
			doc('settings/mobile-app'),
			doc('settings/gpu-monitoring'),
			doc('settings/opentelemetry'),
			doc('settings/analytics')
		]
	},
	{
		label: 'Reverse Proxy & Networking',
		items: [doc('networking/reverse-proxy'), doc('networking/tls'), doc('networking/outbound-proxy')]
	},
	{
		label: 'Security',
		items: [
			doc('security/vulnerability-scans'),
			doc('security/scheduled-image-patching'),
			doc('security/socket-proxy'),
			doc('security/edge-mtls'),
			doc('security/verify-artifacts')
		]
	},
	{
		label: 'Reference',
		items: [
			doc('reference/environment-variables'),
			doc('reference/compose-labels'),
			doc('reference/api'),
			doc('reference/permissions'),
			parent('CLI', 'reference/cli/install', [
				doc('reference/cli/config', 'Configuration'),
				doc('reference/cli/commands', 'Commands'),
				doc('reference/cli/images', 'Images & Security'),
				doc('reference/cli/backups', 'Backups'),
				doc('reference/cli/gitops', 'GitOps & Secrets'),
				doc('reference/cli/swarm', 'Swarm'),
				doc('reference/cli/podman', 'Podman'),
				doc('reference/cli/accounts', 'Accounts & Access'),
				doc('reference/cli/server', 'Server Administration'),
				doc('reference/cli/scripting', 'Scripting')
			])
		]
	},
	{
		label: 'Contributing',
		items: [doc('development/contribute'), doc('development/translate')]
	}
];

// Groups start collapsed; Starlight still opens the group holding the current page.
export const sidebar: SidebarItem[] = [
	...docSections.map((section) => ({ ...section, collapsed: true })),
	{
		label: 'Community',
		collapsed: true,
		items: [{ label: 'Discord', link: DISCORD_URL, attrs: { target: '_blank' } }]
	}
];

export function sectionSlugs(items: SidebarItem[]): string[] {
	return items.flatMap((item) => {
		if (typeof item === 'string') return [item];
		if ('slug' in item) return [item.slug];
		if ('items' in item) return sectionSlugs(item.items);
		return [];
	});
}
