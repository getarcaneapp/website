// Starlight's Vite plugin provides these imports inside its published .astro components.
declare module 'virtual:starlight/components/*' {
	const component: import('astro/runtime/server/index.js').AstroComponentFactory;
	export default component;
}

declare module 'virtual:starlight/user-config' {
	const config: import('@astrojs/starlight/types').StarlightConfig;
	export default config;
}

declare module 'virtual:starlight/project-context' {
	const project: Pick<import('astro').AstroConfig, 'trailingSlash'>;
	export default project;
}

declare module 'virtual:starlight/user-images' {
	export const logos: { dark?: ImageMetadata; light?: ImageMetadata };
}

declare module 'virtual:starlight/pagefind-config' {
	export const pagefindUserConfig: Record<string, unknown>;
}

declare module 'virtual:starlight/user-css';
declare module 'virtual:starlight/optional-css';
