import { useEffect, useRef, useState, useMemo } from '@wordpress/element';
import { createPortal } from '@wordpress/element';
import { Link } from 'gutenverse-core/router';
import { __ } from '@wordpress/i18n';
import { IconCrownBannerSVG, IconNoticeBellSVG, LogoFullColor31SVG } from 'gutenverse-core/icons';
import { applyFilters } from '@wordpress/hooks';
import isEmpty from 'lodash/isEmpty';
import { ButtonUpgradePro, CheckSquare } from 'gutenverse-core/components';
import { versionCompare, useNotificationsState } from '../../helper';

// @since v3.2.0
const getVersionCompatibilityData = (history, currentFrameworkVersion, pluginVersion) => {
    const fallback = {
        pluginFrameworkVersion: null,
        requiredVersion: null,
        requiredFrameworkVersion: null,
        requiresCoreUpdate: false
    };

    if (!history || !history.length) return fallback;

    const latestKnown = history.reduce((currentLatest, entry) => {
        if (!entry?.framework_version || !entry?.plugin_version) {
            return currentLatest;
        }

        if (!currentLatest || versionCompare(entry.plugin_version, currentLatest.plugin_version, '>')) {
            return entry;
        }

        if (versionCompare(entry.plugin_version, currentLatest.plugin_version, '==') && versionCompare(entry.framework_version, currentLatest.framework_version, '>')) {
            return entry;
        }

        return currentLatest;
    }, null);

    const pluginFramework = history.reduce((currentFramework, entry) => {
        if (!entry?.framework_version || !entry?.plugin_version || versionCompare(entry.plugin_version, pluginVersion, '>')) {
            return currentFramework;
        }

        if (!currentFramework || versionCompare(entry.plugin_version, currentFramework.plugin_version, '>')) {
            return entry;
        }

        if (versionCompare(entry.plugin_version, currentFramework.plugin_version, '==') && versionCompare(entry.framework_version, currentFramework.framework_version, '>')) {
            return entry;
        }

        return currentFramework;
    }, null);

    const target = latestKnown && versionCompare(pluginVersion, latestKnown.plugin_version, '<') ? latestKnown : null;

    return {
        pluginFrameworkVersion: pluginFramework?.framework_version || null,
        requiredVersion: target?.plugin_version || null,
        requiredFrameworkVersion: target?.framework_version || null,
        requiresCoreUpdate: target?.framework_version ? versionCompare(target.framework_version, currentFrameworkVersion, '>') : false
    };
};

const getRequiredPluginVersion = (history, currentFrameworkVersion) => {
    if (!history || !history.length) return null;

    const required = history.reduce((currentRequired, entry) => {
        if (!entry?.framework_version || !entry?.plugin_version || !versionCompare(entry.framework_version, currentFrameworkVersion, '<=')) {
            return currentRequired;
        }

        if (!currentRequired) {
            return entry;
        }

        if (versionCompare(entry.framework_version, currentRequired.framework_version, '>')) {
            return entry;
        }

        if (versionCompare(entry.framework_version, currentRequired.framework_version, '==') && versionCompare(entry.plugin_version, currentRequired.plugin_version, '>')) {
            return entry;
        }

        return currentRequired;
    }, null);

    return required?.plugin_version || null;
};

const useVersionCompatibilityData = (readNotifications, markAsRead) => {
    const { adminUrl, pluginVersions } = window['GutenverseDashboard'];
    const { pluginCheck } = window['GutenversePluginVersionList'];
    const { version } = window['gutenverseLoadedFramework'];

    const data = useMemo(() => {
        if (!version || !pluginCheck) {
            return { content: null, count: 0, newIds: [] };
        }

        let count = 0;
        let newIds = [];

        const content = Object.keys(pluginVersions)?.map((installedSlug) => {

            const compatibilitySlug = installedSlug;
            const history = pluginCheck[compatibilitySlug];

            if (!pluginVersions[installedSlug]) {
                return null;
            }

            const v1 = pluginVersions[installedSlug]['version'];

            let needsUpdate = false;
            const compatibility = getVersionCompatibilityData(history, version, v1);
            let v_core_history = compatibility.pluginFrameworkVersion || 'N/A';
            let v2 = null;
            let message = '';

            if (history) {
                v2 = compatibility.requiredVersion || getRequiredPluginVersion(history, version);

                if (v2) {
                    needsUpdate = versionCompare(v1, v2, '<');
                } else {
                    needsUpdate = true;
                    v2 = 'Unknown';
                }

                message = needsUpdate
                    ? compatibility.requiresCoreUpdate && compatibility.requiredFrameworkVersion
                        ? __('Hi! A newer version is available. Please update Gutenverse Core to version ' + compatibility.requiredFrameworkVersion + ' and update this plugin to version: ' + v2 + '.', '--gctd--')
                        : __('Hi! Currently you are using an older version of this plugin. Please update to the compatible version: ' + v2 + '.', '--gctd--')
                    : __('Your plugin version is compatible with the current Gutenverse Core.', '--gctd--');

            } else {
                needsUpdate = true;
                v2 = 'Required';
                message = __('Plugin compatibility data is missing. Please update the plugin to the latest version to ensure compatibility.', '--gctd--');
            }

            let button = null;
            let notificationId = null;
            let isNew = false;
            let mouseEnterAction = undefined;

            if (needsUpdate) {
                notificationId = `gutenverse-version-check-${installedSlug}-${v2}`;
                isNew = !readNotifications.includes(notificationId);

                if (isNew) {
                    count++;
                    newIds.push(notificationId);
                }

                mouseEnterAction = () => markAsRead(notificationId);

                button = <a
                    href={adminUrl + '/plugins.php'}
                    rel="noreferrer"
                    className="guten-version-button guten-primary"
                >
                    {__('Need Update', '--gctd--')}
                </a>;
            } else {
                button = <div className="guten-version-button guten-disable">
                    {__('Updated', '--gctd--')}
                </div>;
            }

            return <div
                key={installedSlug}
                className="gutenverse-version-wrapper"
                onMouseEnter={mouseEnterAction}
            >
                {isNew && <span className="notification-new"></span>}
                <div className="gutenverse-version-notice">
                    <h3>{`${pluginVersions[installedSlug]['name']} v${v1}`}</h3>
                    <h5>{__(`Gutenverse Core v${v_core_history}`, '--gctd--')}</h5>
                    <p>{message}</p>
                    <div className="gutenverse-version-action">
                        {button}
                    </div>
                </div>
            </div>;
        }).filter(item => item !== null);

        return { content, count, newIds };

    }, [version, pluginCheck, pluginVersions, adminUrl, readNotifications, markAsRead]);

    return data;
};

const NotificationList = ({ readNotifications, markAsRead, onUpdateTotal }) => {
    let content = [];
    const notificationList = applyFilters(
        'gutenverse.notification.list',
        [],
        null
    );

    const { total, newIds } = useMemo(() => {
        let currentTotal = 0;
        let ids = [];
        notificationList.map(({ id, show }) => {
            if (show) {
                ids.push(id);
                if (!readNotifications.includes(id)) {
                    currentTotal++;
                }
            }
        });
        return { total: currentTotal, newIds: ids };
    }, [notificationList, readNotifications]);

    useEffect(() => {
        if (onUpdateTotal) onUpdateTotal(total, newIds);
    }, [total, JSON.stringify(newIds)]);

    if (!isEmpty(notificationList)) {
        content = notificationList
            .filter(notification => notification.show)
            .map(notification => {
                const { id, content } = notification;
                const isNew = !readNotifications.includes(id);

                return <div key={id} className="gutenverse-notification-wrapper" onMouseEnter={() => markAsRead(id)}>
                    {isNew && <span className="notification-new"></span>}
                    {content}
                </div>;
            });
    }

    return <>
        <div className="notification-list">
            {!isEmpty(content) ? content : <p className="notification-empty">{__('There is no Notifications', '--gctd--')}</p>}
        </div>
    </>;
};

const VersionCompatibility = ({ content }) => {
    return <div className="content-list">
        {!isEmpty(content) ? content : <p className="notification-empty">{__('All plugins are compatible.', '--gctd--')}</p>}
    </div>;
};

const TabContent = (props) => {
    const { element, showNotifications } = props;
    const [mode, setMode] = useState(null);
    const { readNotifications, markAsRead, markAllRead } = useNotificationsState();

    const [normalNotifTotal, setNormalNotifTotal] = useState(0);
    const [normalNotifIds, setNormalNotifIds] = useState([]);

    const { content: versionContent, count: versionNotifTotal, newIds: versionNotifIds } = useVersionCompatibilityData(readNotifications, markAsRead);

    const totalNotifs = normalNotifTotal + versionNotifTotal;

    const targetElement = element ? element : null;
    if (!targetElement) return;

    const handleNormalTotalUpdate = (total, ids) => {
        setNormalNotifTotal(total);
        setNormalNotifIds(ids);
    };

    const handleMarkAllRead = () => {
        markAllRead([...normalNotifIds, ...versionNotifIds]);
    };


    let content = '';

    switch (mode) {
        case 'version-check':
            content = <VersionCompatibility content={versionContent} updateCount={versionNotifTotal} />;
            break;
        default:
            content = <NotificationList
                readNotifications={readNotifications}
                markAsRead={markAsRead}
                onUpdateTotal={handleNormalTotalUpdate}
            />;
            break;
    }

    const NotifBadge = ({ total }) => {
        return total > 0 ? <span className="notification-total-tab">{total}</span> : null;
    };

    return <>
        <div className={`tab-content ${showNotifications ? 'show' : ''}`}>
            <div className="tab-header">
                <div className={`header-item ${!mode ? 'active' : ''}`} onClick={() => setMode(null)}>
                    <h3>{__('Notification Center', '--gctd--')}</h3>
                    <NotifBadge total={normalNotifTotal} />
                </div>
                <div className={`header-item ${mode === 'version-check' ? 'active' : ''}`} onClick={() => setMode('version-check')}>
                    <h3>{__('Version Compatibility', '--gctd--')}</h3>
                    <NotifBadge total={versionNotifTotal} />
                </div>
                <div className="mark-read" onClick={() => handleMarkAllRead()}>
                    <CheckSquare size={16} />
                </div>
            </div>
            {content}
        </div>
        {totalNotifs > 0 && targetElement && createPortal(<span className="notification-total">{totalNotifs}</span>, targetElement)}
    </>;
};

const Navigation = ({ location }) => {
    const {
        homeSlug,
        pluginVersions,
        upgradeProUrl,
        activeTheme,
        url,
        companionActive,
        showThemeList = true,
    } = window['GutenverseDashboard'];

    const [injectLocation, setInjectLocation] = useState(null);
    const [showNotifications, setShowNotification] = useState(false);
    const { pathname, search } = location;
    const query = new URLSearchParams(search);
    const path = query.get('path') ? query.get('path') : '';

    const iconRef = useRef();
    const more = {
        name: __('More', '--gctd--'),
        slug: homeSlug,
        submenu: true,
        childs: [],
        priority: 55,
    };

    const baseMenus = [
        {
            name: __('Dashboard', '--gctd--'),
            slug: homeSlug,
            path: '',
            priority: 0
        },
        {
            name: __('Ecosystem', '--gctd--'),
            slug: homeSlug,
            path: 'ecosystem',
            priority: 1
        },
        {
            name: __('Blocks', '--gctd--'),
            slug: homeSlug,
            path: 'block-list',
            priority: 2
        },
        {
            name: __('Settings', '--gctd--'),
            slug: homeSlug,
            path: 'settings',
            priority: 4
        },
        {
            name: __('Optimizer', '--gctd--'),
            slug: homeSlug,
            path: 'optimizer',
            priority: 4.5
        },
    ];
    if (showThemeList) {
        baseMenus.push({
            name: __('Theme List', '--gctd--'),
            slug: homeSlug,
            path: 'theme-list',
            priority: 3
        });
    }

    if (!isEmpty(pluginVersions)) {
        more.childs.push({
            name: __('System Status', '--gctd--'),
            slug: homeSlug,
            path: 'system',
            priority: 5
        });
        more.childs.push({
            name: __('Update Notice', '--gctd--'),
            slug: homeSlug,
            path: 'update-notice',
            priority: 5
        });
    } else {
        baseMenus.push({
            name: __('System Status', '--gctd--'),
            slug: homeSlug,
            path: 'system',
            priority: 5
        });
    }

    if (isEmpty(window?.gprodata)) {
        baseMenus.push({
            name: <span>{__('Upgrade to PRO', '--gctd--')}<IconCrownBannerSVG /></span>,
            slug: homeSlug,
            path: 'upgrade-pro',
            priority: 9999,
            upgrade: true,
        });
    }

    baseMenus.push(more);

    const menus = applyFilters(
        'gutenverse.dashboard.route.navigation',
        baseMenus,
        homeSlug,
        companionActive
    ).filter(Boolean);

    const getMenuPriority = menu => menu?.priority ?? Number.POSITIVE_INFINITY;

    menus.sort((a, b) => getMenuPriority(a) - getMenuPriority(b));

    useEffect(() => {
        const submenu = document.querySelector('#toplevel_page_gutenverse .wp-submenu');

        if (!submenu) {
            return undefined;
        }

        const removeUnexpectedSubmenuItems = () => {
            Array.from(submenu.children).forEach((item) => {
                if (!item.dataset?.gutenverseNav) {
                    item.remove();
                }
            });
        };

        removeUnexpectedSubmenuItems();
        setInjectLocation(submenu);

        const observer = new MutationObserver(() => {
            removeUnexpectedSubmenuItems();
        });

        observer.observe(submenu, { childList: true });

        return () => {
            observer.disconnect();
        };
    }, []);

    const renderSubMenu = (menu) => {
        const { childs = [] } = menu;
        const id = Date.now().toString(36);

        return <div key={id} className="navigation-item submenu">
            {menu.name}
            <div className="gutenverse-icon-svg">
                <svg xmlns="http://www.w3.org/2000/svg" width="11" height="6" viewBox="0 0 11 6" fill="none">
                    <path d="M5.49945 4.94645L10.3148 0L11 0.701608L5.83985 6H5.15684L0 0.701608L0.684115 0L5.49945 4.94645Z" fillRule="evenodd" clipRule="evenodd" fill="#99A2A9"/>
                    <mask id="stroke0_4134_2183" fill="white">
                        <path d="M5.49945 4.94645L10.3148 0L11 0.701608L5.83985 6H5.15684L0 0.701608L0.684115 0L5.49945 4.94645Z" fillRule="evenodd" clipRule="evenodd"/>
                    </mask>
                    <path d="M5.49945 4.94645L10.3148 0L11 0.701608L5.83985 6H5.15684L0 0.701608L0.684115 0L5.49945 4.94645Z" strokeWidth="2" stroke="currentColor" mask="url(#stroke0_4134_2183)"/>
                </svg>
            </div>
            <div className="navigation-submenu-items">
                {childs.map((menu) => {
                    if (menu && !menu?.upgrade) {
                        let param = `?page=${menu.slug}`;

                        if ('' !== menu.path) {
                            param += `&path=${menu.path}`;
                        }

                        if (menu.pathDetail) {
                            param += menu.pathDetail;
                        }

                        return <Link
                            index={menu.path}
                            key={menu.path}
                            to={{
                                pathname: pathname,
                                search: param,
                            }}
                            className={`navigation-item ${menu.path === path ? 'active' : ''}`}
                        >
                            {menu.name}
                        </Link>;
                    }

                    return null;
                })}
            </div>
        </div>;
    };

    const renderSidebarNavButton = (menu) => {
        if (menu) {
            let param = `?page=${menu.slug}`;

            if ('' !== menu.path) {
                param += `&path=${menu.path}`;
            }

            if (menu.pathDetail) {
                param += menu.pathDetail;
            }

            return <li key={menu.path} className={`${menu.path === path ? 'current' : ''}`} data-gutenverse-nav="true">
                {
                    menu.external ? <a className="button-upgrade-pro-sidebar" href={menu.link} target="_blank" rel="noreferrer">{menu.name}</a> : <Link
                        index={`${menu.path}`}
                        to={{
                            pathname: pathname,
                            search: param,
                        }}
                    >
                        {menu.name}
                    </Link>
                }
            </li>;
        }

        return null;
    };

    const navigationButton = <>
        <li className="wp-submenu-head" aria-hidden="true" data-gutenverse-nav="true">{__("Gutenverse", '--gctd--')}</li>
        {menus.map((menu) => {
            const { submenu = false, childs = [] } = menu;
            if (submenu) {
                return childs.map((child) => renderSidebarNavButton(child));
            }
            return renderSidebarNavButton(menu);
        })}
    </>;

    return <>
        <div className="navigation-wrapper">
            <div className="plugin-logo">
                <LogoFullColor31SVG />
            </div>
            <div className="navigation-items">
                {menus.map((menu) => {
                    if (menu?.submenu) {
                        return renderSubMenu(menu);
                    }
                    if (menu && !menu?.upgrade) {
                        let param = `?page=${menu.slug}`;

                        if ('' !== menu.path) {
                            param += `&path=${menu.path}`;
                        }

                        if (menu.pathDetail) {
                            param += menu.pathDetail;
                        }

                        return <Link
                            index={menu.path}
                            key={menu.path}
                            to={{
                                pathname: pathname,
                                search: param,
                            }}
                            className={`navigation-item ${menu.path === path ? 'active' : ''}`}
                        >
                            {menu.name}
                        </Link>;
                    }

                    return null;
                })}
            </div>
            <div className="header-right">
                <div id="gutenverse-dashboard-notifications" onClick={() => setShowNotification(!showNotifications)}>
                    <div className="notifications-icon" ref={iconRef}>
                        <IconNoticeBellSVG />
                    </div>
                </div>
                {iconRef.current && <div className={`dashboard-notifications ${showNotifications ? 'show' : ''}`} >
                    <TabContent element={iconRef.current} showNotifications={showNotifications} />
                </div>}
                <ButtonUpgradePro location="dashboard-navigation" isBanner={true} link={`${upgradeProUrl}?utm_source=gutenverse&utm_medium=dashboardnav&utm_client_site=${url}&utm_client_theme=${activeTheme}`} />
            </div>
        </div>
        {injectLocation && createPortal(navigationButton, injectLocation)}
    </>;
};

export default Navigation;
