<?php
/**
 * Post Block Abstract class
 *
 * @author Jegstudio
 * @since 1.0.0
 * @package gutenverse-framework\block
 */

namespace Gutenverse\Framework\Block;

use WP_Term;
use WP_User;

/**
 * Class Post Block Abstract
 *
 * @package gutenverse-framework\block
 */
abstract class Post_Abstract extends Block_Abstract {
	/**
	 * Hold Thumbnail Cache
	 *
	 * @var array
	 */
	private static $thumbnail = array();

	/**
	 * Filter attributes
	 *
	 * @param post_attributes $attr object.
	 */
	public function filter_post_attributes( $attr ) {
		if ( isset( $attr['contentSelection'] ) && 'related' === $attr['contentSelection'] ) {
			$post_id   = $attr['postId'];
			$post_type = get_post_type( $post_id );
			$category  = array();
			$post_tag  = array();

			if ( in_array( $attr['relatedFilter'], array( 'category', 'both' ), true ) ) {
				$cats = get_the_category( $post_id );

				if ( $cats ) {
					foreach ( $cats as $cat ) {
						$category[] = $cat->term_id;
					}
				}
			}

			if ( in_array( $attr['relatedFilter'], array( 'tag', 'both' ), true ) ) {
				$tags = get_the_tags( $post_id );

				if ( $tags ) {
					foreach ( $tags as $tag ) {
						$post_tag[] = $tag->term_id;
					}
				}
			}

			$attr['excludePost'][] = $post_id;

			if ( ! empty( $post_type ) ) {
				$attr['postType'] = $post_type;
			} else {
				$attr['postType'] = array();
			}

			$attr['includeTag'][]      = $post_tag;
			$attr['includeCategory'][] = $category;

			add_filter(
				'gutenverse_default_query_args',
				function ( $args, $filtered_attr ) use ( $attr ) {
					if ( isset( $attr['contentSelection'] ) && 'related' === $attr['contentSelection'] ) {
						if ( in_array( $attr['relatedFilter'], array( 'tag', 'both' ), true ) ) {
							if ( empty( $attr['includeTag'] ) ) {
								$args['tag__in'] = array( 0 );
							}
						}

						if ( in_array( $attr['relatedFilter'], array( 'category', 'both' ), true ) ) {
							if ( empty( $attr['includeCategory'] ) ) {
								$args['category__in'] = array( 0 );
							}
						}
					}

					return $args;
				},
				10,
				2
			);
		}

		$this->attributes = $attr;
	}

	/**
	 * Render block element
	 *
	 * @param boolean $exclude_current : Flag to exclude current post.
	 *
	 * @return mixed
	 */
	public function render_block_element( $exclude_current = false ) {
		if ( isset( $this->attributes['results'] ) ) {
			$results = $this->attributes['results'];
		} else {
			$results = $this->build_query( $this->attributes, $exclude_current );
		}

		if ( ! empty( $results['result'] ) ) {
			$content = $this->render_column( $results['result'] );
		} else {
			$content = $this->empty_content();
		}

		$pagination = $this->render_pagination( $results['prev'], $results['next'], $results['total_page'], $results['page'] );

		return '<div class="guten-block-container">
            ' . apply_filters( 'gutenverse_module_block_container_extend', $content, $this->attributes ) . '
        </div>' . $pagination;
	}

	/**
	 * Get post thumbnail
	 *
	 * @param  int    $post_id Post ID.
	 * @param  string $size    Image size.
	 * @return mixed
	 */
	public function get_thumbnail( $post_id, $size ) {
		$additional_class = '';

		if ( ! has_post_thumbnail( $post_id ) ) {
			$additional_class = 'no_thumbnail';
		}

		$thumbnail =
		'<div class="thumbnail-container ' . $additional_class . '">
            ' . get_the_post_thumbnail( $post_id, $size ) . '
			<div class="guten-overlay"></div>
        </div>';

		return $thumbnail;
	}

	/**
	 * Format Date for frontend view.
	 *
	 * @param  int|\WP_Post $post Post object.
	 * @return mixed
	 */
	public function format_date( $post ) {
		$date_type     = isset( $this->attributes['metaDateType'] ) ? $this->attributes['metaDateType'] : 'published';
		$date_format   = isset( $this->attributes['metaDateFormat'] ) ? $this->attributes['metaDateFormat'] : 'default';
		$custom_format = isset( $this->attributes['metaDateFormatCustom'] ) ? $this->attributes['metaDateFormatCustom'] : '';

		if ( 'both' === $date_type ) {
			$output = gutenverse_get_post_date( $post, $date_format, 'published', $custom_format );
			$output = $output . esc_html__( ' - Updated on ', '--gctd--' );
			$output = $output . gutenverse_get_post_date( $post, $date_format, 'modified', $custom_format );
		} else {
			$output = gutenverse_get_post_date( $post, $date_format, $date_type, $custom_format );
		}

		return $output;
	}

	/**
	 * Render column method
	 *
	 * @param  array $result Result.
	 * @return mixed|string
	 */
	public function render_column( $result ) {
		return '<div class="guten-posts guten-ajax-flag">
            ' . $this->build_column( $result ) . '
        </div>';
	}

	/**
	 * Prepare to build query.
	 *
	 * @param array   $attr Attribute.
	 * @param boolean $exclude_current : Flag to exclude current post.
	 *
	 * @return array
	 */
	protected function build_query( $attr, $exclude_current = false ) {
		if ( isset( $attr['uniqueContent'] ) && 'disable' !== $attr['uniqueContent'] ) {
			if ( ! empty( $attr['excludePost'] ) ) {
				$exclude_post = explode( ',', $attr['excludePost'] );
			} else {
				$exclude_post = array();
			}
			$exclude_post        = array_merge( $this->manager->get_unique_article( $attr['uniqueContent'] ), $exclude_post );
			$attr['excludePost'] = implode( ',', $exclude_post );

			// we need to alter attribute here...
			$this->attributes = $attr;
		}
		$result = $this->get_query( $attr, $exclude_current );

		if ( isset( $attr['uniqueContent'] ) && 'disable' !== $attr['uniqueContent'] ) {
			$this->manager->add_unique_article( $attr['uniqueContent'], $this->collect_post_id( $result ) );
		}

		return $result;
	}

	/**
	 * Extract post id from result.
	 *
	 * @param array $content Content.
	 *
	 * @return array
	 */
	protected function collect_post_id( $content ) {
		$post_ids = array();
		foreach ( $content['result'] as $result ) {
			$post_ids[] = $result->ID;
		}

		return $post_ids;
	}

	/**
	 * Retrieve Query from defined Attribute
	 *
	 * @param array   $attr Attribute.
	 * @param boolean $exclude_current : Flag to exclude current post.
	 *
	 * @return array
	 */
	public static function get_query( $attr, $exclude_current = false ) {
		$attr = self::filter_attribute( $attr );
		if ( array_key_exists( 'dateQuery', $attr ) ) {
			$remaining = 50;
			$date_query = self::validate_date_query( $attr['dateQuery'], 0, $remaining );
			if ( false === $date_query ) {
				// Fail closed: dropping an invalid restriction would broaden the results.
				return array( 'result' => array(), 'next' => false, 'prev' => false, 'page' => 1, 'total_page' => 0 );
			}
			$attr['dateQuery'] = $date_query;
		}
		if ( self::is_jetpack_query( $attr ) ) {
			$result = self::jetpack_query( $attr );
		} else {
			$result = self::default_query( $attr, $exclude_current );
		}

		self::optimize_query( $result );

		return $result;
	}

	/**
	 * Rebuild date queries from a bounded schema, including arrays under time keys.
	 *
	 * @param mixed $query Date query group or clause.
	 * @param int   $depth Current nesting depth.
	 * @param int   $remaining Remaining clause budget.
	 * @return array|false Validated query, or false for invalid input.
	 */
	private static function validate_date_query( $query, $depth, &$remaining ) {
		if ( ! is_array( $query ) || $depth > 5 || --$remaining < 0 ) {
			return false;
		}
		$ranges = array(
			'year' => array( 1, 9999 ), 'month' => array( 1, 12 ), 'monthnum' => array( 1, 12 ),
			'week' => array( 0, 53 ), 'w' => array( 0, 53 ), 'dayofyear' => array( 1, 366 ),
			'day' => array( 1, 31 ), 'dayofweek' => array( 1, 7 ), 'dayofweek_iso' => array( 1, 7 ),
			'hour' => array( 0, 23 ), 'minute' => array( 0, 59 ), 'second' => array( 0, 59 ),
		);
		$clean = array();
		foreach ( $query as $key => $value ) {
			if ( is_int( $key ) || ctype_digit( (string) $key ) ) {
				$value = self::validate_date_query( $value, $depth + 1, $remaining );
				if ( false === $value ) {
					return false;
				}
			} elseif ( 'relation' === $key ) {
				if ( ! is_string( $value ) || ! in_array( strtoupper( $value ), array( 'AND', 'OR' ), true ) ) {
					return false;
				}
				$value = strtoupper( $value );
			} elseif ( 'compare' === $key ) {
				if ( ! is_string( $value ) || ! in_array( strtoupper( $value ), array( '=', '!=', '>', '>=', '<', '<=', 'IN', 'NOT IN', 'BETWEEN', 'NOT BETWEEN' ), true ) ) {
					return false;
				}
				$value = strtoupper( $value );
			} elseif ( 'column' === $key ) {
				if ( ! in_array( $value, array( 'post_date', 'post_date_gmt', 'post_modified', 'post_modified_gmt' ), true ) ) {
					return false;
				}
			} elseif ( 'inclusive' === $key ) {
				if ( ! is_bool( $value ) ) {
					return false;
				}
			} elseif ( 'before' === $key || 'after' === $key ) {
				// These are date values, never nested query groups.
				if ( is_string( $value ) ) {
					if ( ! preg_match( '/\A(\d{4})-(\d{2})-(\d{2})\z/', $value, $parts ) || ! checkdate( (int) $parts[2], (int) $parts[3], (int) $parts[1] ) ) {
						return false;
					}
				} elseif ( is_array( $value ) && ! empty( $value ) ) {
					$date = array();
					foreach ( $value as $part => $number ) {
						if ( ! in_array( $part, array( 'year', 'month', 'day', 'hour', 'minute', 'second' ), true ) || ! self::valid_date_number( $number, $ranges[ $part ] ) ) {
							return false;
						}
						$date[ $part ] = (int) $number;
					}
					if ( isset( $date['year'], $date['month'], $date['day'] ) && ! checkdate( $date['month'], $date['day'], $date['year'] ) ) {
						return false;
					}
					$value = $date;
				} else {
					return false;
				}
			} elseif ( isset( $ranges[ $key ] ) ) {
				$numbers = is_array( $value ) ? $value : array( $value );
				if ( empty( $numbers ) || count( $numbers ) > 50 ) {
					return false;
				}
				foreach ( $numbers as $number ) {
					if ( ! self::valid_date_number( $number, $ranges[ $key ] ) ) {
						return false;
					}
				}
				$value = is_array( $value ) ? array_map( 'intval', array_values( $numbers ) ) : (int) $value;
			} else {
				return false;
			}
			$clean[ $key ] = $value;
		}
		return $clean;
	}

	/**
	 * Validate an integer date component before casting it.
	 *
	 * @param mixed $value Component value.
	 * @param array $range Inclusive bounds.
	 * @return bool
	 */
	private static function valid_date_number( $value, $range ) {
		return ( is_int( $value ) || ( is_string( $value ) && ctype_digit( $value ) && strlen( $value ) <= 4 ) )
			&& $value >= $range[0] && $value <= $range[1];
	}

	/**
	 * Filter Attribute to only include what necessary.
	 *
	 * @param array $attr Filter Attribute.
	 *
	 * @return array
	 */
	public static function filter_attribute( $attr ) {
		$accepted = array(
			'postId',
			'inheritQuery',
			'postType',
			'numberPost',
			'postOffset',
			'includePost',
			'excludePost',
			'excludeCurrentPost',
			'includeCategory',
			'excludeCategory',
			'includeAuthor',
			'includeTag',
			'excludeTag',
			'sortBy',
			'paged',
			'videoOnly',
			'paginationNumberPost',
			'paginationMode',
			'dateQuery',
			'year',
			'monthnum',
			'day',
			'qApi',
			'qSearch',
			'qCategory',
			'qTag',
			'qAuthor',
			'currentBlogId',
		);

		$accepted = apply_filters( 'gutenverse_accept_query_attribute', $accepted, $attr );

		foreach ( $attr as $key => $value ) {
			if ( ! in_array( $key, $accepted, true ) ) {
				unset( $attr[ $key ] );
			}
		}

		if ( isset( $attr['paginationNumberPost'] ) ) {
			$attr['paginationNumberPost'] = max( 1, intval( $attr['paginationNumberPost'] ) );
		}

		if ( isset( $attr['paged'] ) ) {
			$attr['paged'] = intval( $attr['paged'] );
		}

		if ( isset( $attr['numberPost'] ) ) {
			$attr['numberPost'] = max( 1, intval( $attr['numberPost'] ) );
		}

		if ( ! isset( $attr['paginationNumberPost'] ) || ( isset( $attr['paginationMode'] ) && ( 'number' === $attr['paginationMode'] || 'prevnext' === $attr['paginationMode'] ) ) ) {
			$attr['paginationNumberPost'] = $attr['numberPost'];
		}

		if ( ! isset( $attr['sortBy'] ) ) {
			$attr['sortBy'] = 'latest';
		}

		return $attr;
	}

	/**
	 * Check if is jetpack query
	 *
	 * @param array $attr WordPress Jetpack Query.
	 *
	 * @return boolean
	 */
	public static function is_jetpack_query( $attr ) {
		return 'popular_post_jetpack_day' === $attr['sortBy'] || 'popular_post_jetpack_week' === $attr['sortBy'] || 'popular_post_jetpack_month' === $attr['sortBy'] || 'popular_post_jetpack_all' === $attr['sortBy'];
	}

	/**
	 * Filter inclusion/exlusion array
	 *
	 * @param array $arr inclusion/exclusion array.
	 *
	 * @return array
	 */
	public static function filter_array( $arr ) {
		$result = array();

		foreach ( $arr as $item ) {
			$result[] = $item['value'];
		}

		return $result;
	}

	/**
	 * Check whether inherit query is enabled.
	 *
	 * @param array $attr Attribute.
	 *
	 * @return boolean
	 */
	private static function is_inherit_query( $attr ) {
		return isset( $attr['inheritQuery'] ) && ( true === $attr['inheritQuery'] || 'true' === $attr['inheritQuery'] );
	}

	/**
	 * Check whether current render is in a WordPress query template context.
	 *
	 * @param array $attr Attribute.
	 *
	 * @return boolean
	 */
	private static function is_query_template_context( $attr ) {
		return ! empty( $attr['qApi'] ) || is_home() || is_archive() || is_search();
	}

	/**
	 * Use the current WordPress main query as the post result.
	 *
	 * @return array|null
	 */
	private static function main_query_result() {
		global $wp_query;

		if ( ! ( $wp_query instanceof \WP_Query ) ) {
			return null;
		}

		$paged = get_query_var( 'paged' ) ? get_query_var( 'paged' ) : get_query_var( 'page' );
		$paged = $paged ? $paged : 1;
		$paged = max( 1, intval( $paged ) );
		$total = max( 1, intval( $wp_query->max_num_pages ) );

		return array(
			'result'     => $wp_query->posts,
			'next'       => $paged < $total,
			'prev'       => self::has_prev_page( $paged ),
			'page'       => $paged,
			'total_page' => $total,
		);
	}

	/**
	 * Build Query of WordPress Default
	 *
	 * @param array   $attr Attribute.
	 * @param boolean $exclude_current : Flag to exclude current post.
	 *
	 * @return array
	 */
	private static function default_query( $attr, $exclude_current ) {
		$include_category = array();
		$exclude_category = array();
		$result           = array();
		$args             = array();

		$inherit_query          = self::is_inherit_query( $attr );
		$inherit_template_query = $inherit_query && self::is_query_template_context( $attr );

		if ( $inherit_template_query && empty( $attr['qApi'] ) ) {
			$main_query = self::main_query_result();

			if ( null !== $main_query ) {
				return $main_query;
			}
		}

		$args['post_type']   = $attr['postType'];
		$args['post_status'] = 'publish';

		$is_normal_mode = isset( $attr['paginationMode'] ) && in_array( $attr['paginationMode'], array( 'normal-prevnext', 'normal-number' ), true );

		// For native pagination modes, read from URL query parameter.
		if ( $is_normal_mode ) {
			$paged = get_query_var( 'paged' ) ? get_query_var( 'paged' ) : get_query_var( 'page' );
			$paged = $paged ? $paged : 1;
			$paged = max( 1, intval( $paged ) ); // Ensure positive integer.
		} else {
			// For AJAX modes, use attribute.
			$paged = isset( $attr['paged'] ) ? $attr['paged'] : 1;
		}
		$args['paged'] = $paged;

		$post_offset = $inherit_template_query ? 0 : (int) $attr['postOffset'];

		// Calculate offset based on pagination mode.
		if ( $is_normal_mode ) {
			// Native pagination: simple offset calculation.
			// offset = (page - 1) * posts_per_page + initial_offset.
			$args['offset']         = ( ( $paged - 1 ) * $attr['numberPost'] ) + $post_offset;
			$args['posts_per_page'] = $attr['numberPost'];
		} else {
			// AJAX pagination: complex offset for different post counts per page.
			$args['offset']         = self::calculate_offset( $args['paged'], $post_offset, $attr['numberPost'], $attr['paginationNumberPost'] );
			$args['posts_per_page'] = ( $args['paged'] > 1 ) ? $attr['paginationNumberPost'] : $attr['numberPost'];
		}
		$args['no_found_rows']       = ! isset( $attr['paginationMode'] ) || 'disable' === $attr['paginationMode'];
		$args['ignore_sticky_posts'] = 1;

		if ( $inherit_query ) {
			if ( ! empty( $attr['qApi'] ) ) {
				$args['s']             = ! empty( $attr['qSearch'] ) ? esc_attr( $attr['qSearch'] ) : null;
				$args['category_name'] = ! empty( $attr['qCategory'] ) ? esc_attr( $attr['qCategory'] ) : null;
				$args['tag']           = ! empty( $attr['qTag'] ) ? esc_attr( $attr['qTag'] ) : null;
				$args['author']        = ! empty( $attr['qAuthor'] ) ? esc_attr( $attr['qAuthor'] ) : null;
			} else {
				$search_query = get_search_query();
				$object_query = get_queried_object();

				$args['s'] = ! empty( $search_query ) ? esc_attr( $search_query ) : null;

				if ( ! empty( $object_query ) ) {
					if ( $object_query instanceof WP_Term ) {
						switch ( $object_query->taxonomy ) {
							case 'category':
								$args['category_name'] = $object_query->slug;
								break;
							case 'post_tag':
								$args['tag'] = $object_query->slug;
								break;
						}
					}

					if ( $object_query instanceof WP_User ) {
						$args['author'] = $object_query->ID;
					}
				}
			}
		}

		if ( ! $inherit_template_query ) {
			if ( ! empty( $attr['includePost'] ) ) {
				$args['post__in'] = self::filter_array( $attr['includePost'] );
			}

			if ( ! empty( $attr['excludePost'] ) ) {
				$args['post__not_in'] = self::filter_array( $attr['excludePost'] );
			}
			if ( ! empty( $attr['excludeCurrentPost'] ) && $exclude_current ) {
				$current_post_id = get_the_ID();
				if ( isset( $args['post__not_in'] ) ) {
					$post_not_in = $args['post__not_in'];
					if ( ! in_array( $current_post_id, $post_not_in ) ) {
						$args['post__not_in'][] = $current_post_id;
					}
				} else {
					$args['post__not_in'] = array( $current_post_id );
				}
			}

			if ( ! empty( $attr['includeCategory'] ) ) {
				$categories = self::filter_array( $attr['includeCategory'] );
				self::recursive_category( $categories, $include_category );
				$args['category__in'] = $include_category;
			}

			if ( ! empty( $attr['excludeCategory'] ) ) {
				$categories = self::filter_array( $attr['excludeCategory'] );
				self::recursive_category( $categories, $exclude_category );
				$args['category__not_in'] = $exclude_category;
			}

			if ( ! empty( $attr['includeAuthor'] ) ) {
				$args['author__in'] = self::filter_array( $attr['includeAuthor'] );
			}

			if ( ! empty( $attr['includeTag'] ) ) {
				$args['tag__in'] = self::filter_array( $attr['includeTag'] );
			}

			if ( ! empty( $attr['excludeTag'] ) ) {
				$args['tag__not_in'] = self::filter_array( $attr['excludeTag'] );
			}

			// order.
			if ( 'latest' === $attr['sortBy'] ) {
				$args['orderby'] = 'date';
				$args['order']   = 'DESC';
			}

			if ( 'oldest' === $attr['sortBy'] ) {
				$args['orderby'] = 'date';
				$args['order']   = 'ASC';
			}

			if ( 'alphabet_asc' === $attr['sortBy'] ) {
				$args['orderby'] = 'title';
				$args['order']   = 'ASC';
			}

			if ( 'alphabet_desc' === $attr['sortBy'] ) {
				$args['orderby'] = 'title';
				$args['order']   = 'DESC';
			}

			if ( 'random' === $attr['sortBy'] ) {
				$args['orderby'] = 'rand';
			}

			if ( 'random_week' === $attr['sortBy'] ) {
				$args['orderby']    = 'rand';
				$args['date_query'] = array(
					array(
						'after' => '1 week ago',
					),
				);
			}

			if ( 'random_month' === $attr['sortBy'] ) {
				$args['orderby']    = 'rand';
				$args['date_query'] = array(
					array(
						'after' => '1 year ago',
					),
				);
			}

			if ( 'most_comment' === $attr['sortBy'] ) {
				$args['orderby'] = 'comment_count';
				$args['order']   = 'DESC';
			}

			if ( isset( $attr['videoOnly'] ) && true === $attr['videoOnly'] ) {
				$args['tax_query'] = array(
					array(
						'taxonomy' => 'post_format',
						'field'    => 'slug',
						'terms'    => array(
							'post-format-video',
						),
						'operator' => 'IN',
					),
				);
			}

			// date.
			if ( isset( $attr['dateQuery'] ) ) {
				$args['date_query'] = $attr['dateQuery'];
			}
			if ( isset( $attr['year'] ) ) {
				$args['year'] = $attr['year'];
			}
			if ( isset( $attr['day'] ) ) {
				$args['day'] = $attr['day'];
			}
			if ( isset( $attr['monthnum'] ) ) {
				$args['monthnum'] = $attr['monthnum'];
			}
		}

		$args = apply_filters( 'gutenverse_default_query_args', $args, $attr );

		// Query.
		$query = new \WP_Query( $args );

		foreach ( $query->posts as $post ) {
			$result[] = $post;
		}

		wp_reset_postdata();

		$total_next = $is_normal_mode ? $attr['numberPost'] : $attr['paginationNumberPost'];

		return array(
			'result'     => $result,
			'next'       => self::has_next_page( $query->found_posts, $args['paged'], $args['offset'], $attr['numberPost'], $total_next ),
			'prev'       => self::has_prev_page( $args['paged'] ),
			'page'       => $args['paged'],
			'total_page' => self::count_total_page( isset( $attr['paginationMode'] ) ? $attr['paginationMode'] : '', $query->found_posts, $args['paged'], $args['offset'], $attr['numberPost'], $attr['paginationNumberPost'] > 0 ? $attr['paginationNumberPost'] : 1 ),
		);
	}

	/**
	 * Get category to its child.
	 *
	 * @param array $categories Category to be checked.
	 * @param array $result Result for recursive category.
	 */
	private static function recursive_category( $categories, &$result ) {
		foreach ( $categories as $category ) {
			if ( ! in_array( $category, $result, true ) ) {
				$result[] = $category;
				$children = get_categories( array( 'parent' => $category ) );

				if ( ! empty( $children ) ) {
					$child_id = array();
					foreach ( $children as $child ) {
						$child_id[] = $child->term_id;
					}
					self::recursive_category( $child_id, $result );
				}
			}
		}
	}

	/**
	 * Jetpack Query
	 *
	 * @param array $attr Attribute.
	 *
	 * @return array
	 */
	private static function jetpack_query( $attr ) {
		$result = array();

		if ( function_exists( 'stats_get_csv' ) ) {
			switch ( $attr['sortBy'] ) {
				case 'popular_post_jetpack_week':
					$days = 7;
					break;
				case 'popular_post_jetpack_month':
					$days = 30;
					break;
				case 'popular_post_jetpack_day':
					$days = 2;
					break;
				case 'popular_post_jetpack_all':
				default:
					$days = - 1;
					break;
			}

			$top_posts = stats_get_csv(
				'postviews',
				array(
					'days'  => $days,
					'limit' => $attr['numberPost'] + 5,
				)
			);

			if ( ! $top_posts ) {
				return array();
			}

			$counter = 0;
			foreach ( $top_posts as $post ) {
				$the_post = get_post( $post['post_id'] );

				if ( ! $the_post ) {
					continue;
				}

				if ( 'post' !== $the_post->post_type ) {
					continue;
				}

				++$counter;
				$result[] = get_post( $post['post_id'] );

				if ( $counter === $attr['numberPost'] ) {
					break;
				}
			}
		}

		return array(
			'result'     => $result,
			'next'       => false,
			'prev'       => false,
			'total_page' => 1,
		);
	}

	/**
	 * Build element with wrapper
	 *
	 * @param string $element_name Element name.
	 * @param string $inner Inner element.
	 * @param array  $array_classes Classes.
	 * @param array  $array_data Data attribute.
	 * @param array  $id Element ID.
	 *
	 * @return string
	 */
	protected function render_wrapper( $element_name, $inner, $array_classes = array(), $array_data = array(), $id = null ) {
		$classes = '';
		$data    = '';

		foreach ( $array_classes as $class ) {
			$classes = $classes . ' ' . $class;
		}

		foreach ( $array_data as $key => $value ) {
			$data = $data . ' data-' . $key . '="' . $value . '"';
		}

		if ( $id ) {
			$id = 'id="' . $id . '"';
		}

		$classes = 'gutenverse guten-' . $element_name . $classes . ' ' . $this->get_element_id();

		return '<div ' . $id . ' class="' . $classes . '" ' . $data . '>' . $inner . '</div>';
	}

	/**
	 * Get settings attribute
	 *
	 * @return string
	 */
	protected function render_settings() {
		if ( isset( $this->attributes['elementId'] ) ) {
			$keys = $this->get_ajax_param();

			$attr = array_filter(
				$this->attributes,
				function ( $key ) use ( $keys ) {
					return in_array( $key, $keys, true );
				},
				ARRAY_FILTER_USE_KEY
			);

			$attr['paged'] = 1;
			$attr['class'] = isset( $this->id ) ? $this->id : null;

			if ( is_multisite() ) {
				$attr['currentBlogId'] = get_current_blog_id();
			}

			return htmlspecialchars( wp_json_encode( $attr ), ENT_QUOTES, 'UTF-8' );
		}
	}

	/**
	 * Render pagination
	 *
	 * @param  bool $prev Prev.
	 * @param  bool $next Next.
	 * @param  int  $total Total page.
	 * @param  int  $page Number page.
	 * @return string
	 */
	protected function render_pagination( $prev = false, $next = false, $total = 1, $page = 1 ) {
		$output          = '';
		$icon            = esc_attr( $this->attributes['paginationIcon'] ?? '' );
		$icon_type       = isset( $this->attributes['paginationIconType'] ) ? esc_attr( $this->attributes['paginationIconType'] ) : 'icon';
		$icon_svg        = isset( $this->attributes['paginationIconSVG'] ) ? $this->attributes['paginationIconSVG'] : '';
		$icon_position   = esc_attr( $this->attributes['paginationIconPosition'] ?? null );
		$pre_next_text   = esc_attr( $this->attributes['paginationPrevNextText'] ?? '' );
		$prev_inner_text = esc_attr( $this->attributes['paginationPrevText'] ?? '' );
		$next_innet_text = esc_attr( $this->attributes['paginationNextText'] ?? '' );
		$prev_icon       = esc_attr( $this->attributes['paginationPrevIcon'] ?? '' );
		$prev_icon_type  = isset( $this->attributes['paginationPrevIconType'] ) ? esc_attr( $this->attributes['paginationPrevIconType'] ) : 'icon';
		$prev_icon_svg   = isset( $this->attributes['paginationPrevIconSVG'] ) ? $this->attributes['paginationPrevIconSVG'] : '';
		$next_icon       = esc_attr( $this->attributes['paginationNextIcon'] ?? '' );
		$next_icon_type  = isset( $this->attributes['paginationNextIconType'] ) ? esc_attr( $this->attributes['paginationNextIconType'] ) : 'icon';
		$next_icon_svg   = isset( $this->attributes['paginationNextIconSVG'] ) ? $this->attributes['paginationNextIconSVG'] : '';

		if ( in_array( $this->attributes['paginationMode'], array( 'loadmore', 'scrollload' ), true ) && $next ) {
			$output = '<span data-load="' . esc_attr( $this->attributes['paginationLoadmoreText'] ) . '" data-loading="' . esc_attr( $this->attributes['paginationLoadingText'] ) . '"> ' . esc_attr( $this->attributes['paginationLoadmoreText'] ) . '</span>';

			if ( ! empty( $icon ) || 'svg' === $icon_type ) {
				$icon_html = $this->render_icon( $icon_type, $icon, $icon_svg );
				if ( 'before' === $icon_position ) {
					$output = $icon_html . $output;
				} else {
					$output = $output . $icon_html;
				}
			}

			$output = '<div class="guten-block-loadmore icon-position-' . $icon_position . '">' . $output . '</div>';
			$output = '<div class="guten-block-pagination guten-align">' . apply_filters( 'gutenverse_module_block_pagination_extend', $output, $this->attributes ) . '</div>';
		}

		if ( 'prevnext' === $this->attributes['paginationMode'] && $total > 1 ) {
			$next = $next ? '' : 'disabled';
			$prev = $prev ? '' : 'disabled';

			$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg );
			$next_text = $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );

			if ( $pre_next_text && 'false' !== $pre_next_text ) {
				$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg ) . ' ' . $prev_inner_text;
				$next_text = $next_innet_text . '  ' . $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );
			}

			$prev_link = 1 === $page ? '<a href="#" class="btn-pagination prev disabled ' . esc_attr( $prev ) . '" title="' . $prev_inner_text . '">' . $prev_text . '</a>' : '<a href="#" class="btn-pagination prev ' . esc_attr( $prev ) . '" title="' . $prev_inner_text . '">' . $prev_text . '</a>';
			$next_link = $total <= $page ? '<a href="#" class="btn-pagination next disabled ' . esc_attr( $next ) . '" title="' . $next_innet_text . '">' . $next_text . '</a>' : '<a href="#" class="btn-pagination next ' . esc_attr( $next ) . '" title="' . $next_innet_text . '">' . $next_text . '</a>';

			$output =
			'<div class="guten_block_nav ' . esc_attr( 'additional_class' ) . '" data-page="' . $page . '">
				' . $prev_link . '
				' . $next_link . '
			</div>';
		}

		if ( 'number' === $this->attributes['paginationMode'] && $total > 1 ) {
			$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg );
			$next_text = $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );

			if ( $pre_next_text && 'false' !== $pre_next_text ) {
				$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg ) . ' ' . esc_html__( 'Prev', '--gctd--' );
				$next_text = $next_innet_text . '  ' . $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );
			}

			$output = '<div class="guten_block_nav" data-page="' . $page . '">';

			if ( $page > 1 ) {
				$output .= '<a href="#" class="btn-pagination prev" title="' . $prev_inner_text . "\">{$prev_text}</a> ";
			}

			if ( $page > 2 ) {
				$output .= '<a href="#" class="btn-pagination" data-page="1">1</a> ';
				if ( $page > 3 ) {
					$output .= '<span class="pagination-elipsis">...</span>  ';
				}
			}

			if ( $page > 1 ) {
				$output .= '<a href="#" class="btn-pagination" data-page="' . ( $page - 1 ) . '">' . ( $page - 1 ) . '</a> ';
			}

			$output .= '<span class="btn-pagination current">' . $page . '</span> ';

			if ( $page < $total ) {
				$output .= '<a href="#" class="btn-pagination" data-page="' . ( $page + 1 ) . '">' . ( $page + 1 ) . '</a> ';
			}

			if ( $page < $total - 1 ) {
				if ( $page < $total - 2 ) {
					$output .= '<span class="pagination-elipsis">...</span>  ';
				}
				$output .= '<a href="#" class="btn-pagination" data-page="' . $total . '">' . $total . '</a> ';
			}

			if ( $page < $total ) {
				$output .= '<a href="#" class="btn-pagination next" title="' . esc_html__( 'Next', '--gctd--' ) . "\">{$next_text}</a>";
			}

			$output .= '</div>';
		}

		// Normal Prev Next Pagination (Native).
		if ( 'normal-prevnext' === $this->attributes['paginationMode'] && $total > 1 ) {
			$prev_url = $prev ? $this->get_pagination_url( $page - 1 ) : '#';
			$next_url = $next ? $this->get_pagination_url( $page + 1 ) : '#';

			$prev_class = $prev ? '' : 'disabled';
			$next_class = $next ? '' : 'disabled';

			$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg );
			$next_text = $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );

			if ( $pre_next_text && 'false' !== $pre_next_text ) {
				$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg ) . ' ' . $prev_inner_text;
				$next_text = $next_innet_text . '  ' . $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );
			}

			$prev_link = sprintf(
				'<a href="%s" class="btn-pagination prev %s" title="%s">%s</a>',
				esc_url( $prev_url ),
				esc_attr( $prev_class ),
				esc_attr( $prev_inner_text ),
				$prev_text
			);

			$next_link = sprintf(
				'<a href="%s" class="btn-pagination next %s" title="%s">%s</a>',
				esc_url( $next_url ),
				esc_attr( $next_class ),
				esc_attr( $next_innet_text ),
				$next_text
			);

			$output = sprintf(
				'<div class="guten_block_nav native-pagination" data-page="%d">
					%s
					%s
				</div>',
				$page,
				$prev_link,
				$next_link
			);
		}

		// Normal Number Pagination (Native).
		if ( 'normal-number' === $this->attributes['paginationMode'] && $total > 1 ) {
			$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg );
			$next_text = $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );

			if ( $pre_next_text && 'false' !== $pre_next_text ) {
				$prev_text = $this->render_icon( $prev_icon_type, $prev_icon, $prev_icon_svg ) . ' ' . esc_html__( 'Prev', '--gctd--' );
				$next_text = $next_innet_text . '  ' . $this->render_icon( $next_icon_type, $next_icon, $next_icon_svg );
			}

			$output = '<div class="guten_block_nav native-pagination" data-page="' . $page . '">';

			// Previous button.
			if ( $page > 1 ) {
				$prev_url = $this->get_pagination_url( $page - 1 );
				$output  .= sprintf(
					'<a href="%s" class="btn-pagination prev" title="%s">%s</a> ',
					esc_url( $prev_url ),
					esc_attr( $prev_inner_text ),
					$prev_text
				);
			}

			// First page + ellipsis.
			if ( $page > 2 ) {
				$output .= sprintf(
					'<a href="%s" class="btn-pagination" data-page="1">1</a> ',
					esc_url( $this->get_pagination_url( 1 ) )
				);
				if ( $page > 3 ) {
					$output .= '<span class="pagination-elipsis">...</span>  ';
				}
			}

			// Previous page number.
			if ( $page > 1 ) {
				$output .= sprintf(
					'<a href="%s" class="btn-pagination" data-page="%d">%d</a> ',
					esc_url( $this->get_pagination_url( $page - 1 ) ),
					$page - 1,
					$page - 1
				);
			}

			// Current page.
			$output .= '<span class="btn-pagination current">' . $page . '</span> ';

			// Next page number.
			if ( $page < $total ) {
				$output .= sprintf(
					'<a href="%s" class="btn-pagination" data-page="%d">%d</a> ',
					esc_url( $this->get_pagination_url( $page + 1 ) ),
					$page + 1,
					$page + 1
				);
			}

			// Last page + ellipsis.
			if ( $page < $total - 1 ) {
				if ( $page < $total - 2 ) {
					$output .= '<span class="pagination-elipsis">...</span>  ';
				}
				$output .= sprintf(
					'<a href="%s" class="btn-pagination" data-page="%d">%d</a> ',
					esc_url( $this->get_pagination_url( $total ) ),
					$total,
					$total
				);
			}

			// Next button.
			if ( $page < $total ) {
				$next_url = $this->get_pagination_url( $page + 1 );
				$output  .= sprintf(
					'<a href="%s" class="btn-pagination next" title="%s">%s</a>',
					esc_url( $next_url ),
					esc_html__( 'Next', '--gctd--' ),
					$next_text
				);
			}

			$output .= '</div>';
		}

		return $output;
	}

	/**
	 * Get pagination URL for native pagination
	 *
	 * @param  int $page_num Page number.
	 * @return string
	 */
	protected function get_pagination_url( $page_num ) {
		// Use WordPress native function for proper URL generation
		// This handles pretty permalinks correctly (e.g., /page/2/ instead of ?paged=2).
		return get_pagenum_link( $page_num );
	}

	/**
	 * Optimize query
	 *
	 * @param array $results array of query result.
	 */
	private static function optimize_query( $results ) {
		self::cache_thumbnail( $results );
	}

	/**
	 * Cache thumbnail so it won't retrieve another on other query.
	 *
	 * @param array $results array of query result.
	 */
	public static function cache_thumbnail( $results ) {
		$thumbnails = array();

		foreach ( $results['result'] as $result ) {
			if ( ! in_array( $result->ID, self::$thumbnail, true ) ) {
				$thumbnails[]      = get_post_thumbnail_id( $result->ID );
				self::$thumbnail[] = $result->ID;
			}
		}

		if ( ! empty( $thumbnails ) ) {
			$query = array(
				'post__in'  => $thumbnails,
				'post_type' => 'attachment',
				'showposts' => count( $thumbnails ),
			);

			get_posts( $query );
		}
	}

	/**
	 * Calculate Offset
	 *
	 * @param int $paged Current Page.
	 * @param int $offset Offset post.
	 * @param int $number_post Number post for first page.
	 * @param int $number_post_ajax Number post for ajax request.
	 *
	 * @return int
	 */
	private static function calculate_offset( $paged, $offset, $number_post, $number_post_ajax ) {
		$new_offset = 0;

		if ( isset( $offset['size'] ) ) {
			$offset = $offset['size'];
		}

		$paged = (int) $paged;

		if ( 1 === $paged ) {
			$new_offset = (int) $offset;
		}

		if ( 2 === $paged ) {
			$new_offset = $number_post + (int) $offset;
		}

		if ( 3 <= $paged ) {
			$new_offset = $number_post + (int) $offset + ( $number_post_ajax * ( $paged - 2 ) );
		}

		return $new_offset;
	}

	/**
	 * Check if we have next page
	 *
	 * @param int $total Total number of query result.
	 * @param int $curpage Current Page.
	 * @param int $offset Offset post.
	 * @param int $perpage Number post for first page.
	 * @param int $perpage_ajax Number post for ajax request.
	 *
	 * @return bool
	 */
	private static function has_next_page( $total, $curpage = 1, $offset = 0, $perpage = 2, $perpage_ajax = 2 ) {
		$curpage = (int) $curpage;

		if ( 1 === $curpage ) {
			return (int) $total > (int) $offset + (int) $perpage;
		}

		if ( $curpage > 1 ) {
			return (int) $total > (int) $offset + (int) $perpage_ajax;
		}

		return false;
	}

	/**
	 * Check if we have previous page
	 *
	 * @param int $curpage Current Page.
	 *
	 * @return bool
	 */
	private static function has_prev_page( $curpage = 1 ) {
		if ( $curpage <= 1 ) {
			return false;
		}

		return true;
	}

	/**
	 * Get total count of total page
	 *
	 * @param string $pagination_mode Mode Pagination.
	 * @param int    $total Total number of query result.
	 * @param int    $curpage Current Page.
	 * @param int    $offset Offset post.
	 * @param int    $perpage Number post for first page.
	 * @param int    $perpage_ajax Number post for ajax request.
	 *
	 * @return int
	 */
	private static function count_total_page( $pagination_mode, $total, $curpage = 1, $offset = 0, $perpage = 2, $perpage_ajax = 2 ) {
		$perpage = max( 1, (int) $perpage );

		if ( ! in_array( $pagination_mode, array( 'loadmore', 'scrollload' ), true ) ) {
			$perpage_ajax = $perpage;
		}

		$perpage_ajax = max( 1, (int) $perpage_ajax );
		$remain       = max( 0, (int) $total - ( (int) $offset + $perpage ) );

		return (int) $curpage + (int) ceil( $remain / $perpage_ajax );
	}
}
