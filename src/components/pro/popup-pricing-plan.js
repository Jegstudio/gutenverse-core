import apiFetch from '@wordpress/api-fetch';
import { __, sprintf } from '@wordpress/i18n';
import { IconCloseSVG } from 'gutenverse-core/icons';
import { useEffect, useRef, useState } from '@wordpress/element';
import { Checkout } from '@freemius/checkout';
import { ensurePricingPlanData, getPricingPlanFallback } from '../../helper/pricing-plan';
import { resolveCheckoutProvider, getFreemiusCheckoutConfig } from '../../helper/checkout-provider';
import { isPricingPromotionExpired } from '../../helper/pricing-promotion';

const TRACKING_TIMEOUT = 2000;
const CLOSE_REQUEST_EVENT = 'gutenverse:pricing-popup-close-request';
const TRACKING_API_PATH = 'gutenverse-client/v1/freemius/checkout-tracking';
const LEMON_CHECKOUT_URL_API_PATH = 'gutenverse-client/v1/lemon-squeezy/checkout-url';
const LEMON_JS_URL = 'https://app.lemonsqueezy.com/js/lemon.js';
const LEMON_SCRIPT_ID = 'gutenverse-lemon-squeezy-js';
const BADGES = [
    __('No Credit Card Required', '--gctd--'),
    __('Lifetime Support', '--gctd--'),
    __('Money-Back Guarantee', '--gctd--'),
];

const FEATURES = {
    main: [
        { label: __('1 Sites Licenses', '--gctd--'), include: ['basic'] },
        { label: __('10 Sites Licenses', '--gctd--'), include: ['professional'] },
        { label: __('100 Sites Licenses', '--gctd--'), include: ['agency'] },
        { label: __('1000 Sites Licenses', '--gctd--'), include: ['enterprise'] },
        { label: __('Priority Support', '--gctd--'), include: ['all'] },
        { label: __('Lifetime Updates', '--gctd--'), include: ['all'] },
    ],
    essential_features: [
        { label: __('User-First UI/UX', '--gctd--'), include: ['all'] },
        { label: __('FSE (Full Site Editing) Compatible', '--gctd--'), include: ['all'] },
        { label: __('Smooth Responsive Editor Preview', '--gctd--'), include: ['all'] },
        { label: __('Global Color & Typography', '--gctd--'), include: ['all'] },
        { label: __('Multipurpose Blocks', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Form Blocks', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('News Blocks', '--gctd--'), include: ['all'], limited: ['basic'] },
    ],
    fse: [
        { label: __('Latest Native WordPress Standard', '--gctd--'), include: ['all'] },
        { label: __('Seamless Editing', '--gctd--'), include: ['all'] },
        { label: __('Custom Editor Responsive Breakpoints', '--gctd--'), include: ['all'] },
        { label: __('Custom Header', '--gctd--'), include: ['all'] },
        { label: __('Custom Footer', '--gctd--'), include: ['all'] },
        { label: __('Custom Templates', '--gctd--'), include: ['all'] },
        { label: __('Custom Patterns', '--gctd--'), include: ['all'] },
        { label: __('Custom Pages', '--gctd--'), include: ['all'] },
        { label: __('Custom Archives', '--gctd--'), include: ['all'] },
    ],
    demo: [
        { label: __('10 Unibiz Demos', '--gctd--'), include: ['basic'] },
        { label: __('50 Unibiz Demos', '--gctd--'), include: ['professional', 'agency', 'enterprise'] },
        { label: __('350+ Section Template', '--gctd--'), include: ['basic'] },
        { label: __('800+ Section Template', '--gctd--'), include: ['professional', 'agency', 'enterprise'] },
        { label: __('25 Layouts', '--gctd--'), include: ['basic'] },
        { label: __('40 Layouts', '--gctd--'), include: ['professional', 'agency', 'enterprise'] },
        { label: __('4000+ Icons', '--gctd--'), include: ['all'] },
        { label: __('One Click Import', '--gctd--'), include: ['all'] },
    ],
    animation: [
        { label: __('Standard Animation Effects', '--gctd--'), include: ['all'] },
        { label: __('Responsive Animation Breakpoints', '--gctd--'), include: ['all'] },
        { label: __('Advanced Animation Effect', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Layout Animation', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Mouse Animation Effects', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Background Animation Effects', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Lottie Animation Support', '--gctd--'), include: ['all'], except: ['basic'] },
    ],
    adv_script_style: [
        { label: __('Advance Responsive Control', '--gctd--'), include: ['all'] },
        { label: __('Shape Divider', '--gctd--'), include: ['all'] },
        { label: __('Sticky Block', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Advance Visual Effect & Styling', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Custom JS & CSS Scripts', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Custom Font', '--gctd--'), include: ['all'], except: ['basic'] },
    ],
    data_builder: [
        { label: __('Mega Menu Builder', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Dynamic Data', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Conditional Logic Content', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Advance Slider', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Advance Tabs', '--gctd--'), include: ['all'] },
    ],
    popup: [
        { label: __('Drag and drop Popup builder', '--gctd--'), include: ['all'] },
        { label: __('Popup Builder', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Advance Trigger Options', '--gctd--'), include: ['all'], except: ['basic'] },
    ],
    news: [
        { label: __('Advance Posts Filter', '--gctd--'), include: ['all'] },
        { label: __('Advance Posts Sorting', '--gctd--'), include: ['all'] },
        { label: __('Advance Posts Blocks', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Single Posts Blocks', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('News Archives Blocks', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Unique Content Group', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Auto Update RSS Blocks', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Single Post Pagination', '--gctd--'), include: ['all'], except: ['basic'] },
    ],
    form: [
        { label: __('Basic Form Block & Builder', '--gctd--'), include: ['all'] },
        { label: __('Custom Actions', '--gctd--'), include: ['all'] },
        { label: __('Form Security & Compliance', '--gctd--'), include: ['all'] },
        { label: __('Email & Notifications', '--gctd--'), include: ['all'] },
        { label: __('Form Data Management', '--gctd--'), include: ['all'] },
        { label: __('Advance Form Logic & inputs', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Advance Form Builder', '--gctd--'), include: ['all'], limited: ['basic'] },
        { label: __('Payment Form', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Multi Step Form', '--gctd--'), include: ['all'], except: ['basic'] },
        { label: __('Calculation Form', '--gctd--'), include: ['all'], except: ['basic'] },
    ],
    performance: [
        { label: __('FSE Optimized', '--gctd--'), include: ['all'] },
        { label: __('Lightweight Assets', '--gctd--'), include: ['all'] },
        { label: __('Optimize DOM Size', '--gctd--'), include: ['all'] },
        { label: __('Modular & Minified JS/CSS', '--gctd--'), include: ['all'] },
        { label: __('Lazy Loading & Responsive Images', '--gctd--'), include: ['all'] },
        { label: __('Core Web Vitals Ready', '--gctd--'), include: ['all'] },
        { label: __('Smart Style File Management', '--gctd--'), include: ['all'] },
        { label: __('Instant Preload', '--gctd--'), include: ['all'], except: ['basic'] },
    ],
    theme_builder: [
        { label: __('Drag and Drop Themes Creation', '--gctd--'), include: ['all'] },
        { label: __('Advance Theme Styling & Customization', '--gctd--'), include: ['all'] },
        { label: __('Global Style & fonts Manager', '--gctd--'), include: ['all'] },
        { label: __('Modular & Minified JS/CSS', '--gctd--'), include: ['all'] },
        { label: __('Lazy Loading & Responsive Images', '--gctd--'), include: ['all'] },
        { label: __('Assets Manager', '--gctd--'), include: ['all'] },
        { label: __('One Click Export', '--gctd--'), include: ['all'] },
    ]
};

const PLAN_DESCRIPTIONS = {
    basic: __('Suitable for individual WordPress site users.', '--gctd--'),
    professional: __('Ideal for users who own multiple WordPress sites.', '--gctd--'),
    agency: __('Suitable for an agency who works for dozens of clients.', '--gctd--'),
    enterprise: __('Great for enterprises who manage a lot of websites.', '--gctd--'),
};

const FEATURE_GROUP_TITLES = {
    main: __('', '--gctd--'),
    essential_features: __('Essential Features', '--gctd--'),
    fse: __('FSE (Full Site Editing)', '--gctd--'),
    demo: __('Demo & Library', '--gctd--'),
    animation: __('Animation', '--gctd--'),
    adv_script_style: __('Advanced Script & Style', '--gctd--'),
    data_builder: __('Data & Builder', '--gctd--'),
    popup: __('Popup', '--gctd--'),
    news: __('News', '--gctd--'),
    form: __('Form', '--gctd--'),
    performance: __('Performance Optimization', '--gctd--'),
    theme_builder: __('Themes Builder', '--gctd--'),
};

const LIMITED_BADGE_LABEL = __('Limited', '--gctd--');

const FeatureStatusIcon = ({ isExcept }) => (
    <svg
        className="gutenverse-pricing-card__feature-icon"
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
    >
        {isExcept ? (
            <>
                <circle cx="7" cy="7" r="7" fill="currentColor" opacity="1" />
                <path
                    d="M4.375 4.375L9.625 9.625M9.625 4.375L4.375 9.625"
                    stroke="white"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                />
            </>
        ) : (
            <>
                <circle cx="7" cy="7" r="7" fill="currentColor" opacity="`" />
                <path
                    d="M4.375 7.175L6.125 8.925L9.625 5.425"
                    stroke="white"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </>
        )}
    </svg>
);

const formatPrice = (value, currency = 'USD') => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return null;
    }

    return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        minimumFractionDigits: value % 1 === 0 ? 0 : 1,
        maximumFractionDigits: 1,
    }).format(value);
};

const getPlanFeatureGroups = (slug) => Object.entries(FEATURES)
    .map(([groupKey, features]) => ({
        key: groupKey,
        title: FEATURE_GROUP_TITLES[groupKey],
        features: features
            .filter(({ include = [] }) => include.includes('all') || include.includes(slug))
            .map((feature) => ({
                ...feature,
                isLimited: feature?.limited?.includes(slug),
                isExcept: feature?.except?.includes(slug),
            })),
    }))
    .filter(({ features }) => features.length);

const normalizePlan = (plan, { eventExpired = false } = {}) => {
    const slug = plan?.slug || '';
    const currency = plan?.currency || 'USD';
    const actualPrice = plan?.actual_price;
    const discountAmount = Number(plan?.discount_amount || 0);
    const discountedPrice = plan?.discounted_price;
    const hasDiscount = discountAmount > 0 && actualPrice;
    const showDiscount = hasDiscount && !eventExpired;
    const billedAnnualPrice = showDiscount ? discountedPrice : actualPrice || discountedPrice;
    const displayedMonthlyPrice = billedAnnualPrice / 12;
    const regularMonthlyPrice = actualPrice / 12;

    return {
        ...plan,
        name: plan?.label || plan?.name || '',
        featured: Boolean(plan?.is_featured) || slug === 'professional',
        price: formatPrice(displayedMonthlyPrice, currency) || __('Contact Us', '--gctd--'),
        oldPrice: showDiscount ? formatPrice(regularMonthlyPrice, currency) : null,
        billed: sprintf(
            __('Billed annually. Pay %s/year today', '--gctd--'),
            formatPrice(billedAnnualPrice, currency)
        ),
        renewal: showDiscount
            ? sprintf(
                __('Renew at regular rate %s/year', '--gctd--'),
                formatPrice(actualPrice, currency)
            )
            : null,
        description: PLAN_DESCRIPTIONS[slug] || __('Upgrade to unlock more Gutenverse features.', '--gctd--'),
        sale: showDiscount ? sprintf(__('Sale %s%%', '--gctd--'), discountAmount) : null,
    };
};


let lemonScriptPromise = null;

const isLemonSqueezyReady = () => (
    typeof window !== 'undefined'
    && window?.LemonSqueezy?.Url
    && typeof window.LemonSqueezy.Url.Open === 'function'
);

const initializeLemonSqueezy = () => {
    if (isLemonSqueezyReady()) {
        return window.LemonSqueezy;
    }

    if (typeof window !== 'undefined' && typeof window.createLemonSqueezy === 'function') {
        window.createLemonSqueezy();
    }

    return isLemonSqueezyReady() ? window.LemonSqueezy : null;
};

const ensureLemonSqueezyLoaded = () => {
    const lemonSqueezy = initializeLemonSqueezy();

    if (lemonSqueezy) {
        return Promise.resolve(lemonSqueezy);
    }

    if (lemonScriptPromise) {
        return lemonScriptPromise;
    }

    lemonScriptPromise = new Promise((resolve, reject) => {
        if (typeof document === 'undefined') {
            reject(new Error(__('Lemon Squeezy checkout is not available.', '--gctd--')));
            return;
        }

        let attempts = 0;
        const maxAttempts = 200;
        const checkReady = () => {
            const nextLemonSqueezy = initializeLemonSqueezy();

            if (nextLemonSqueezy) {
                resolve(nextLemonSqueezy);
                return;
            }

            if (attempts >= maxAttempts) {
                reject(new Error(__('Lemon Squeezy checkout script failed to initialize.', '--gctd--')));
                return;
            }

            attempts += 1;
            window.setTimeout(checkReady, 50);
        };

        let script = document.getElementById(LEMON_SCRIPT_ID)
            || document.querySelector('script[src*="app.lemonsqueezy.com/js/lemon.js"]');

        if (!script) {
            script = document.createElement('script');
            script.id = LEMON_SCRIPT_ID;
            script.src = LEMON_JS_URL;
            script.defer = true;
            script.async = true;
            document.head.appendChild(script);
        }

        script.addEventListener('load', checkReady);
        script.addEventListener('error', () => {
            reject(new Error(__('Failed to load Lemon Squeezy checkout script.', '--gctd--')));
        }, { once: true });

        checkReady();
    }).catch((error) => {
        lemonScriptPromise = null;
        throw error;
    });

    return lemonScriptPromise;
};


const PopupPricingPlan = ({ onClose, pricingUrl = '', hideStandardPlan = false }) => {
    const runtime = window['GutenverseConfig'] ? window['GutenverseConfig'] : window['GutenverseDashboard'];
    const [pricingPlan, setPricingPlan] = useState(() => getPricingPlanFallback());
    const [checkoutRequest, setCheckoutRequest] = useState({ planKey: null, loading: false, error: '' });
    const plans = (pricingPlan.active_promotion || [])
        .filter((plan) => !hideStandardPlan || plan?.slug !== 'standard')
        .map((plan) => normalizePlan(plan, {
            eventExpired: isPricingPromotionExpired(pricingPlan),
        }));
    const fsCheckoutRef = useRef(null);
    const closePromiseRef = useRef(null);
    const hasClosedRef = useRef(false);
    const handleCloseRef = useRef(null);
    const lemonCheckoutRequestRef = useRef(false);
    const hasPlans = plans.length > 0;
    const checkoutProvider = resolveCheckoutProvider(pricingPlan);
    const isPreparingLemonCheckout = 'lemon_squeezy' === checkoutProvider && checkoutRequest.loading;

    const getTrackingPayload = ({ action, plan = null, checkoutData = null } = {}) => {
        let searchParams = null;

        try {
            searchParams = new URL(pricingUrl || runtime?.upgradeProUrl || '').searchParams;
        } catch (error) {
            searchParams = null;
        }

        return {
            action,
            source: searchParams?.get('utm_source') || 'gutenverse',
            medium: searchParams?.get('utm_medium') || 'pricing-popup',
            campaign: searchParams?.get('utm_campaign') || pricingPlan?.event_name || 'freemius-checkout',
            client_site: searchParams?.get('utm_client_site') || runtime?.clientUrl || runtime?.url || window?.location?.origin || '',
            client_theme: searchParams?.get('utm_client_theme') || runtime?.activeTheme || '',
            current_url: window?.location?.href || '',
            pricing_url: pricingUrl || runtime?.upgradeProUrl || '',
            product_id: pricingPlan?.product_id || null,
            plan_id: plan?.plan_id || checkoutData?.plan_id || null,
            pricing_id: plan?.pricing_id || checkoutData?.pricing_id || null,
            plan_slug: plan?.slug || null,
            plan_name: plan?.name || null,
            coupon_code: isPricingPromotionExpired(pricingPlan) ? '' : plan?.coupon_code,
            discount_amount: isPricingPromotionExpired(pricingPlan) ? '' : plan?.discount_amount,
            external_id: checkoutData?.purchase?.license_id,
            checkout_data: checkoutData,
        };
    };

    const getPlanKey = (plan) => plan?.slug || plan?.plan_id || plan?.pricing_id || plan?.name;

    const sendTrackingData = async (payload) => {
        if (!payload?.pricing_url) {
            return;
        }

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller ? window.setTimeout(() => controller.abort(), TRACKING_TIMEOUT) : null;

        try {
            await apiFetch({
                path: TRACKING_API_PATH,
                method: 'POST',
                data: payload,
                signal: controller?.signal,
            });
        } catch (error) {
            return null;
        } finally {
            if (timeoutId) {
                window.clearTimeout(timeoutId);
            }
        }
    };

    const handleClose = ({ action = 'close_popup', plan = null, checkoutData = null } = {}) => {
        if (hasClosedRef.current) {
            return closePromiseRef.current;
        }

        hasClosedRef.current = true;
        onClose();
        closePromiseRef.current = sendTrackingData(getTrackingPayload({ action, plan, checkoutData }))
            .finally(() => {
                closePromiseRef.current = null;
            });

        return closePromiseRef.current;
    };

    handleCloseRef.current = handleClose;

    useEffect(() => {
        let isMounted = true;

        ensurePricingPlanData().then((nextPricingPlan) => {
            if (isMounted) {
                setPricingPlan(nextPricingPlan);
            }
        });

        const requestClose = () => {
            handleCloseRef.current?.();
        };

        document.addEventListener(CLOSE_REQUEST_EVENT, requestClose);

        return () => {
            isMounted = false;
            lemonCheckoutRequestRef.current = false;
            document.removeEventListener(CLOSE_REQUEST_EVENT, requestClose);
        };
    }, []);

    const getLemonCheckoutPayload = (plan) => {
        const trackingPayload = getTrackingPayload({ action: 'lemon_checkout_open', plan });
        const lemonVariantId = plan?.lemon_variant_id || plan?.variant_id || '';

        return {
            product_id: plan?.product_id || pricingPlan?.product_id || '',
            variant_id: lemonVariantId,
            lemon_variant_id: lemonVariantId,
            plan_slug: plan?.slug || '',
            tier: plan?.tier || plan?.slug || '',
            plan_name: plan?.name || '',
            coupon_code: trackingPayload?.coupon_code || '',
            source: trackingPayload?.source || '',
            medium: trackingPayload?.medium || '',
            campaign: trackingPayload?.campaign || '',
            client_site: trackingPayload?.client_site || '',
            client_theme: trackingPayload?.client_theme || '',
            current_url: trackingPayload?.current_url || '',
            pricing_url: trackingPayload?.pricing_url || '',
            custom: {
                action: trackingPayload?.action || '',
                source: trackingPayload?.source || '',
                medium: trackingPayload?.medium || '',
                campaign: trackingPayload?.campaign || '',
                client_site: trackingPayload?.client_site || '',
                client_theme: trackingPayload?.client_theme || '',
                current_url: trackingPayload?.current_url || '',
                pricing_url: trackingPayload?.pricing_url || '',
            },
        };
    };

    const handleLemonCheckoutSuccess = (plan, checkoutData) => {
        sendTrackingData(getTrackingPayload({
            action: 'checkout_success',
            plan,
            checkoutData,
        }));
    };

    const handleLemonCheckout = async (plan) => {
        if (lemonCheckoutRequestRef.current) {
            return;
        }

        lemonCheckoutRequestRef.current = true;
        const planKey = getPlanKey(plan);

        setCheckoutRequest({ planKey, loading: true, error: '' });

        try {
            const response = await apiFetch({
                path: LEMON_CHECKOUT_URL_API_PATH,
                method: 'POST',
                data: getLemonCheckoutPayload(plan),
            });

            const checkoutUrl = response?.checkout_url || '';

            if (!checkoutUrl) {
                throw new Error(response?.message || __('No checkout URL returned.', '--gctd--'));
            }

            const lemonCheckout = await ensureLemonSqueezyLoaded();
            lemonCheckout.Setup?.({
                eventHandler: (event) => {
                    if ('Checkout.Success' === event?.event) {
                        handleLemonCheckoutSuccess(plan, event?.data || event);
                    }
                },
            });
            lemonCheckoutRequestRef.current = false;
            setCheckoutRequest({ planKey: null, loading: false, error: '' });
            onClose();
            lemonCheckout.Url.Open(checkoutUrl);
        } catch (error) {
            lemonCheckoutRequestRef.current = false;
            setCheckoutRequest({
                planKey,
                loading: false,
                error: error?.message || __('Failed to request Lemon checkout URL.', '--gctd--'),
            });
        }
    };

    const handleCheckout = (plan) => {
        if ('lemon_squeezy' === checkoutProvider) {
            handleLemonCheckout(plan);
            return;
        }

        if ('default' === checkoutProvider) {
            const checkoutUrl = pricingPlan?.default_checkout_url || pricingUrl || runtime?.upgradeProUrl || '';

            if (checkoutUrl) {
                window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
            }

            return;
        }

        const checkoutOptions = getFreemiusCheckoutConfig(pricingPlan);
        const planKey = getPlanKey(plan);
        if (!checkoutOptions.public_key || !checkoutOptions.product_id || !plan?.plan_id || !plan?.pricing_id) {
            setCheckoutRequest({ planKey, loading: false, error: __('Checkout is currently unavailable. Please try again later.', '--gctd--') });
            return;
        }


        const openOptions = {
            title: __('Gutenverse Checkout', '--gctd--'),
            plan_id: plan.plan_id,
            pricing_id: plan.pricing_id,
            billing_cycle: 'annual',
            currency: 'auto',
            coupon: isPricingPromotionExpired(pricingPlan) ? '' : plan?.coupon_code,
            success: (data) => handleClose({ action: 'checkout_success', plan, checkoutData: data }),
        };

        try {
            if (!fsCheckoutRef.current) {
                fsCheckoutRef.current = new Checkout(checkoutOptions);
            }
            setCheckoutRequest({ planKey: null, loading: false, error: '' });
            fsCheckoutRef.current.open(openOptions);
        } catch (error) {
            fsCheckoutRef.current = null;
            setCheckoutRequest({ planKey, loading: false, error: __('Unable to open checkout. Please try again.', '--gctd--') });
        }
    };

    return (
        <div className="gutenverse-pricing-popup">
            <button
                type="button"
                className="gutenverse-pricing-popup__close"
                aria-label={__('Close pricing popup', '--gctd--')}
                onClick={() => onClose()}
            >
                <IconCloseSVG size={20} />
            </button>
            <div className="gutenverse-pricing-popup__hero">
                {hasPlans ? <><h2 className="gutenverse-pricing-popup__title">{__('Affordable Pricing Plan', '--gctd--')}</h2>
                    <p className="gutenverse-pricing-popup__subtitle">
                        {__('Gutenverse helps maximize your WordPress website\'s potential. Upgrade to PRO for more features.', '--gctd--')}
                    </p>
                    <div className="gutenverse-pricing-popup__badges">
                        {BADGES.map((badge) => (
                            <span key={badge} className="gutenverse-pricing-popup__badge">{badge}</span>
                        ))}
                    </div></> : <>
                    <div className="gutenverse-pricing-popup__empty-state">
                        <h2 className="gutenverse-pricing-popup__title">{__('Pricing plans are currently under maintenance.', '--gctd--')}</h2>
                        <p className="gutenverse-pricing-popup__subtitle">{__('Please check back soon. New plans will be available soon.', '--gctd--')}</p>
                    </div>
                </>
                }
            </div>
            <div className="gutenverse-pricing-popup__cards">
                {hasPlans && plans.map((plan) => {
                    const planFeatureGroups = getPlanFeatureGroups(plan.slug);
                    const planKey = getPlanKey(plan);
                    const isRequestingCheckout = checkoutRequest.loading && checkoutRequest.planKey === planKey;
                    const isCheckoutDisabled = isPreparingLemonCheckout;
                    const checkoutError = checkoutRequest.planKey === planKey ? checkoutRequest.error : '';

                    return (
                        <article
                            key={plan.name}
                            className={`gutenverse-pricing-card${plan.featured ? ' is-featured' : ''}`}
                        >
                            <div className="gutenverse-pricing-card__header">
                                <h3>{plan.name}</h3>
                                {plan.featured && (
                                    <span className="gutenverse-pricing-card__pill">{__('Popular', '--gctd--')}</span>
                                )}
                            </div>
                            <div className="gutenverse-pricing-card__body">
                                <div className="gutenverse-pricing-card__pricing">
                                    {plan.oldPrice && <span className="gutenverse-pricing-card__old-price">{plan.oldPrice}</span>}
                                    {plan.sale && <span className="gutenverse-pricing-card__sale">{plan.sale}</span>}
                                    <div className="gutenverse-pricing-card__price-row">
                                        <span className="gutenverse-pricing-card__price">{plan.price}</span>
                                        <span className="gutenverse-pricing-card__period">{__('/mo', '--gctd--')}</span>
                                    </div>
                                    <p className="gutenverse-pricing-card__billing">{plan.billed}</p>
                                    {plan.renewal && <p className="gutenverse-pricing-card__renewal">{plan.renewal}</p>}
                                </div>
                                <div
                                    className="gutenverse-pricing-card__button"
                                    aria-disabled={isCheckoutDisabled}
                                    onClick={() => {
                                        if (!isCheckoutDisabled) {
                                            handleCheckout(plan);
                                        }
                                    }}
                                >
                                    <span>{isRequestingCheckout ? __('Preparing Checkout...', '--gctd--') : __('Purchase Now', '--gctd--')}</span>
                                    <span aria-hidden="true">&#8250;</span>
                                </div>
                                {checkoutError && (
                                    <div className="gutenverse-pricing-card__checkout-error">
                                        {checkoutError}
                                    </div>
                                )}
                                <p className="gutenverse-pricing-card__description">{plan.description}</p>
                                <div className="gutenverse-pricing-card__feature-groups">
                                    {planFeatureGroups.map((group) => (
                                        <div
                                            key={`${plan.name}-${group.key}`}
                                            className="gutenverse-pricing-card__feature-group"
                                        >
                                            <h4 className="gutenverse-pricing-card__feature-title">{group.title}</h4>
                                            <ul className="gutenverse-pricing-card__features">
                                                {group.features.map((feature) => (
                                                    <li
                                                        key={`${plan.name}-${group.key}-${feature.label}`}
                                                        className={feature.isExcept ? 'is-except' : ''}
                                                    >
                                                        <FeatureStatusIcon isExcept={feature.isExcept} />
                                                        <span>{feature.label}</span>
                                                        {feature.isLimited && (
                                                            <span className="gutenverse-pricing-card__feature-badge">
                                                                {LIMITED_BADGE_LABEL}
                                                            </span>
                                                        )}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </article>
                    );
                })
                }
            </div>
        </div>
    );
};

export default PopupPricingPlan;
