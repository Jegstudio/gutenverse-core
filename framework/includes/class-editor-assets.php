<?php
/**
 * Editor Assets class
 *
 * @author Jegstudio
 * @since 1.0.0
 * @package gutenverse-framework
 */

namespace Gutenverse\Framework;

/**
 * Class Editor Assets
 *
 * @package gutenverse
 */
class Editor_Assets {
	/**
	 * Admin runtimes initialized during the current request.
	 *
	 * @var array<string, bool>
	 */
	private $bootstrapped_admin_runtimes = array();

	/**
	 * Init constructor.
	 */
	public function __construct() {
		add_action( 'admin_footer', array( $this, 'register_root' ) );
		add_action( 'enqueue_block_editor_assets', array( $this, 'register_script' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_media_runtime' ), 5 );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_backend' ) );
	}

	/**
	 * Bootstrap the Core runtime on supported Media Library screens.
	 *
	 * @param string $hook_suffix Current admin page hook.
	 * @return void
	 */
	public function enqueue_media_runtime( $hook_suffix ) {
		if ( ! in_array( $hook_suffix, array( 'upload.php', 'media-new.php' ), true ) ) {
			return;
		}

		$this->bootstrap_admin_runtime( 'media' );
	}

	/**
	 * Bootstrap a supported Gutenverse admin runtime.
	 *
	 * Core owns the complete GutenverseConfig assignment. Extensions may add
	 * values through gutenverse_admin_runtime_config before it is localized.
	 *
	 * @param string $runtime Runtime identifier.
	 * @return bool Whether the runtime is available for this request.
	 */
	public function bootstrap_admin_runtime( $runtime ) {
		$runtime = sanitize_key( $runtime );

		if ( ! is_admin() || 'media' !== $runtime ) {
			return false;
		}

		if ( isset( $this->bootstrapped_admin_runtimes[ $runtime ] ) ) {
			return true;
		}

		$script_handle = apply_filters( 'gutenverse_admin_runtime_script_handle', 'gutenverse-core-event', $runtime );

		if ( ! wp_script_is( $script_handle, 'registered' ) ) {
			return false;
		}

		$config = $this->gutenverse_config( $runtime );

		wp_enqueue_script( $script_handle );
		wp_localize_script( $script_handle, 'GutenverseConfig', $config );

		$this->bootstrapped_admin_runtimes[ $runtime ] = true;

		/**
		 * Fires after a supported Gutenverse admin runtime has Core configuration.
		 *
		 * @param string $runtime Runtime identifier.
		 */
		do_action( 'gutenverse_include_admin_runtime', $runtime );

		return true;
	}

	/**
	 * Check if theme support blobal import
	 *
	 * @return boolean
	 */
	private function check_theme_support_global() {
		return apply_filters( 'gutenverse_themes_support_section_global_style', false );
	}

	/**
	 * Register Javascript Script
	 */
	public function register_script() {
		wp_enqueue_style( 'gutenverse-remove-default-style', get_stylesheet_uri() );

		$settings = get_option( 'gutenverse-settings' );
		$default  = '';

		if ( ! isset( $settings['frontend_settings']['remove_template_part_margin'] ) || $settings['frontend_settings']['remove_template_part_margin'] ) {
			$default = '
				.wp-block-template-part {
					margin-block-start: 0!important;
					margin-block-end: 0!important;
				}
			';
		}

		$enqueue_default = apply_filters(
			'gutenverse_remove_default_style',
			$default,
			$settings
		);

		if ( ! empty( $enqueue_default ) ) {
			wp_add_inline_style( 'gutenverse-remove-default-style', $enqueue_default );
		}

		// Register & Enqueue Style.
		wp_enqueue_style(
			'gutenverse-editor-style',
			GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/css/editor.css',
			array( 'wp-edit-blocks', 'fontawesome-gutenverse', 'gutenverse-iconlist' ),
			GUTENVERSE_FRAMEWORK_VERSION
		);

		wp_enqueue_style( 'gutenverse-frontend-style' );

		wp_enqueue_script( 'gutenverse-core-event' );

		wp_enqueue_script( 'gutenverse-frontend-event' );

		wp_localize_script(
			apply_filters( 'gutenverse_editor_script_handle', 'gutenverse-core-event' ),
			'GutenverseConfig',
			$this->gutenverse_config()
		);

		wp_enqueue_script( 'gutenverse-components-event' );

		wp_enqueue_script( 'gutenverse-blocks-event' );

		/** Polyfil for version 6.6 */
		if ( ! wp_script_is( 'react-jsx-runtime', 'registered' ) ) {
			wp_register_script(
				'react-jsx-runtime',
				GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/js/react-jsx-runtime.js',
				array( 'react' ),
				GUTENVERSE_FRAMEWORK_VERSION,
				true
			);
		}

		do_action( 'gutenverse_include_block' );
	}

	/**
	 * Gutenverse Config
	 *
	 * @return array
	 */
	public function gutenverse_config( $admin_runtime = 'editor' ) {
		$admin_runtime  = sanitize_key( $admin_runtime );
		$template       = get_user_meta( get_current_user_id(), 'gutense_templates_viewed', true );
		$global_setting = get_option( 'gutenverse-global-setting' );
		$settings_data  = get_option( 'gutenverse-settings', array() );
		$upload_path    = wp_upload_dir();

		$config                             = array();
		$config['globals']                  = array();
		$config['fonts']                    = ( new Fonts() )->get_font_settings();
		$config['customFonts']              = ( new Fonts() )->get_custom_font_settings();
		$config['globalColors']             = wp_get_global_settings( array( 'color', 'palette' ) );
		$config['imagePlaceholder']         = GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/img/img-placeholder.jpg';
		$config['imgDir']                   = GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/img';
		$config['videoDir']                 = GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/video';
		$config['libraryApi']               = GUTENVERSE_FRAMEWORK_LIBRARY_URL . 'wp-json/gutenverse-server/v1';
		$config['openedTemplate']           = $template ? $template : array();
		$config['globalSetting']            = ! empty( $global_setting ) ? $global_setting : array();
		$config['userId']                   = get_current_user_id();
		$config['isTools']                  = (bool) defined( 'GUTENVERSE_TOOLS' );
		$config['settingsData']             = is_array( $settings_data ) ? $settings_data : array();
		$config['globalVariable']           = Init::instance()->global_variable->get_global_variable();
		$config['adminUrl']                 = admin_url();
		$config['themeListUrl']             = admin_url( 'admin.php?page=gutenverse&path=theme-list' );
		$config['plugins']                  = self::list_plugin();
		$config['canActivatePlugins']       = current_user_can( 'activate_plugins' );
		$config['ecosystemUrl']             = admin_url( 'admin.php?page=gutenverse&path=ecosystem' );
		$config['gtniconURL']               = Init::instance()->assets->get_gtnicon_url();
		$config['fontawesomeURL']           = Init::instance()->assets->get_fontawesome_url();
		$config['themesUrl']                = GUTENVERSE_FRAMEWORK_THEMES_URL;
		$config['upgradeProUrl']            = gutenverse_upgrade_pro();
		$config['documentationUrl']         = GUTENVERSE_FRAMEWORK_DOCUMENTATION_URL;
		$config['proDemoUrl']               = GUTENVERSE_FRAMEWORK_SERVER_URL;
		$config['proSiteUrl']            	= GUTENVERSE_FRAMEWORK_PRO_URL;
		$config['uploadPath']               = $upload_path['baseurl'];
		$config['updateLicensePage']        = admin_url( 'admin.php?page=gutenverse&path=license' );
		$config['autoBlockRecovery']        = gutenverse_autoblock_recovery();
		$config['missingBlocksWarn']        = gutenverse_missing_blocks();
		$config['eventBanner']              = gutenverse_get_event_banner();
		$config['adsBannerThemeTF']         = gutenverse_get_ads_banner_theme_tf();
		$config['isUsingGutenverseThemeTF'] = apply_filters( 'gutenverse_tp_plus_mechanism', false );
		$config['clientUrl']                = get_site_url();
		$config['activeTheme']              = get_option( 'stylesheet' );
		$config['supportGlobalImport']      = $this->check_theme_support_global();
		$config['defaultImageLoad']         = $this->get_default_image_load_option();
		$config['pricingPlan']              = gutenverse_get_pricing_plan();
		$config['jnewsBlocksPricingPlan']   = gutenverse_jnews_get_pricing_plan();
		$config['is_wporg_theme']           = gutenverse_is_wporg_theme();
		$config['adminRuntime']             = $admin_runtime;

		if ( defined( 'GUTENVERSE' ) ) {
			$config['oldImagePlaceholder'] = plugins_url( GUTENVERSE ) . '/assets/img/img-placeholder.jpg';
		}

		if ( 'media' === $admin_runtime ) {
			$config = apply_filters( 'gutenverse_admin_runtime_config', $config, $admin_runtime );
		} else {
			$config['serverBlockMetadata'] = Blocks::get_server_block_metadata();
			$config = apply_filters( 'gutenverse_block_config', $config );
		}

		// The runtime is selected by Core and must not be overridden by an extension.
		$config['adminRuntime'] = $admin_runtime;

		return $config;
	}

	/**
	 * Get default image load setting.
	 */
	private function get_default_image_load_option() {
		$options = get_option( 'gutenverse-settings' );
		if ( isset( $options['performance']['default_image_load'] ) ) {
			$default_image_load = $options['performance']['default_image_load'];
			if ( ! empty( $default_image_load ) ) {
				return $default_image_load;
			}
		}
		return 'eager';
	}

	/**
	 * Get List Of Installed Plugin.
	 *
	 * @return array
	 */
	public static function list_plugin( $with_deps = false ) {
		$plugins = array();
		$active  = array();

		foreach ( get_option( 'active_plugins' ) as  $plugin ) {
			$active[] = explode( '/', $plugin )[0];
		}
		if ( is_multisite() ) {
			foreach ( get_site_option( 'active_sitewide_plugins' ) as $key => $plugin ) {
				$active[] = explode( '/', $key )[0];
			}
		}

		foreach ( get_plugins() as $key => $plugin ) {
			$slug            = explode( '/', $key )[0];
			$data            = array();
			$data['active']  = in_array( $slug, $active, true );
			$data['version'] = $plugin['Version'];
			$data['name']    = $plugin['Name'];
			$data['path']    = str_replace( '.php', '', $key );

			if ( $with_deps ) {
				$requires_plugins = isset( $plugin['RequiresPlugins'] ) ? $plugin['RequiresPlugins'] : '';
				if ( ! empty( $requires_plugins ) ) {
					$requires_plugins = array_map( 'trim', explode( ',', $requires_plugins ) );
				} else {
					$requires_plugins = array();
				}
				$data['requiresPlugins'] = $requires_plugins;
			}
			$plugins[ $slug ] = $data;
		}

		return $plugins;
	}

	/**
	 * Add root div
	 */
	public function register_root() {
		?>
		<div id='gutenverse-root'></div><div id='gutenverse-error'></div>
		<?php
	}

	/**
	 * Enqueue Backend Font
	 */
	public function enqueue_backend() {
		wp_enqueue_style(
			'gutenverse-roboto-font',
			GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/fonts/roboto/roboto.css',
			array(),
			GUTENVERSE_FRAMEWORK_VERSION
		);

		wp_enqueue_style(
			'gutenverse-poppins-font',
			GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/fonts/poppins/poppins.css',
			array(),
			GUTENVERSE_FRAMEWORK_VERSION
		);

		wp_enqueue_style(
			'gutenverse-heebo-font',
			GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/fonts/heebo/heebo.css',
			array(),
			GUTENVERSE_FRAMEWORK_VERSION
		);

		wp_enqueue_style(
			'gutenverse-jakarta-sans-font',
			GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/fonts/plus-jakarta-sans/plus-jakarta-sans.css',
			array(),
			GUTENVERSE_FRAMEWORK_VERSION
		);

		wp_enqueue_style(
			'gutenverse-toolbar',
			GUTENVERSE_FRAMEWORK_URL_PATH . '/assets/css/toolbar.css',
			array(),
			GUTENVERSE_FRAMEWORK_VERSION
		);
		wp_enqueue_style(
			'gutenverse-google-fonts-host-grostesk',
			'https://fonts.googleapis.com/css2?family=Host+Grotesk:ital,wght@0,300..800;1,300..800&display=swap',
			false,
			1
		);
	}
}
