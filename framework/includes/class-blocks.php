<?php
/**
 * Blocks class
 *
 * @author Jegstudio
 * @since 1.0.0
 * @package gutenverse-framework
 */

namespace Gutenverse\Framework;

/**
 * Class Blocks
 *
 * @package gutenverse
 */
class Blocks {
	/**
	 * Blocks constructor.
	 */
	public function __construct() {
		add_filter( 'block_categories_all', array( $this, 'block_category' ), 9999999 );
		add_filter( 'gutenverse_force_dynamic', '__return_true' );

		/**
		 * These functions used to be called inside init hook.
		 * But because framework called using init hook.
		 * Now these functions will be called directly.
		 */
		$this->register_blocks();
	}

	/**
	 * Metadata already registered and localized by WordPress.
	 * The editor also uses it for the list of disabled or unregistered blocks.
	 *
	 * @return array
	 */
	public static function get_server_block_metadata() {

		error_log( 'get_server_block_metadata------' );
		$metadata = array();
		$blocks   = \WP_Block_Type_Registry::get_instance()->get_all_registered();

		foreach ( $blocks as $name => $block ) {
			$namespace = explode( '/', $name, 2 )[0];
			if ( ! in_array( $namespace, array( 'gutenverse', 'gutenverse-pro', 'jnews-blocks' ), true ) ) {
				continue;
			}

			error_log( print_r( $block, true ) );

			foreach ( array( 'title', 'description', 'keywords' ) as $field ) {
				if ( ! empty( $block->$field ) ) {
					$metadata[ $name ][ $field ] = $block->$field;
				}
			}
		}

		return $metadata;
	}

	/**
	 * Gutenverse categories
	 *
	 * @return array
	 */
	public function gutenverse_categories() {
		$categories = apply_filters(
			'gutenverse_block_categories',
			array(
				'gutenverse-structure' => esc_html__( 'Gutenverse Wrapper', '--gctd--' ),
			)
		);

		$categories = array_map(
			function ( $slug, $title ) {
				return array(
					'slug'  => $slug,
					'title' => $title,
				);
			},
			array_keys( $categories ),
			$categories
		);

		return $categories;
	}

	/**
	 * Block Category
	 *
	 * @param array $categories Block Categories.
	 *
	 * @return array
	 */
	public function block_category( $categories ) {
		return array_merge(
			$this->gutenverse_categories(),
			$categories
		);
	}

	/**
	 * Register All Blocks
	 */
	public function register_blocks() {
		// Dynamic block.
		$this->register_dynamic_block( GUTENVERSE_FRAMEWORK_DIR . '/block/section/block.json' );
		$this->register_dynamic_block( GUTENVERSE_FRAMEWORK_DIR . '/block/wrapper/block.json' );
		$this->register_dynamic_block( GUTENVERSE_FRAMEWORK_DIR . '/block/column/block.json' );
		$this->register_dynamic_block( GUTENVERSE_FRAMEWORK_DIR . '/block/container/block.json' );
	}

	/**
	 * Register dynamic block.
	 *
	 * @param string $json Path to block.json.
	 */
	private function register_dynamic_block( $json ) {
		if ( ! file_exists( $json ) ) {
			return;
		}

		$block_json = gutenverse_get_json( $json );

		if ( isset( $block_json['class_callback'] ) ) {
			$instance = new $block_json['class_callback']();

			register_block_type(
				$json,
				array(
					'render_callback' => array( $instance, 'render' ),
				)
			);
		}
	}
}
