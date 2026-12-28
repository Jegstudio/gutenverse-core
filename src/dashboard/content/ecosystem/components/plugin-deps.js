import { __ } from '@wordpress/i18n';
const pluginLists = window?.GutenverseDashboard?.plugins || [];

export const getPluginDeps = (installed, plugins) => {
    const requiresPlugins = installed?.requiresPlugins || [];

    // A dependency is "missing" if it doesn't exist in plugins OR exists but is not active
    const missingPlugins = requiresPlugins
        .filter(dep => !plugins?.[dep]?.active)
        .map(dep => pluginLists?.[dep]?.name || dep);

    const canInstall = missingPlugins.length === 0;
    let depsString = null;

    if (!canInstall) {
        if (missingPlugins.length === 1) {
            depsString = <>{__("Please activate ", '--gctd--')}<b>{missingPlugins[0]}</b>{__(" before activating this plugin.", '--gctd--')}</>;
        } else if (missingPlugins.length === 2) {
            depsString = <>{__("Please activate ", '--gctd--')}<b>{missingPlugins[0]}</b>{__(" and ", '--gctd--')}<b>{missingPlugins[1]}</b>{__(" before activating this plugin.", '--gctd--')}</>;
        } else {
            const last = missingPlugins[missingPlugins.length - 1];
            const rest = missingPlugins.slice(0, -1);
            depsString = <>{__("Please activate ", '--gctd--')}{rest.map((plugin, index) => <span key={index}><b>{plugin}</b>, </span>)}{__("and ", '--gctd--')}<b>{last}</b>{__(" before activating this plugin.", '--gctd--')}</>;
        }
    }

    return { canInstall, missingPlugins, depsString };
};
