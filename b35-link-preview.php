<?php
/*
Plugin Name: Link Preview
Description: Renders social-style link preview cards via a Gutenberg block
Author: Bram Esposito
Author URI: http://bramesposito.com
Version: 0.1.0
Text Domain: b35-link-preview
License: MIT
*/

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'init', function () {
	register_block_type( __DIR__ . '/build/link-preview' );
} );

add_action( 'rest_api_init', function () {
	register_rest_route( 'b35/v1', '/link-preview', [
		'methods'             => 'GET',
		'callback'            => 'b35_link_preview_fetch',
		'permission_callback' => function () {
			return current_user_can( 'edit_posts' );
		},
		'args'                => [
			'url' => [
				'required'          => true,
				'sanitize_callback' => 'esc_url_raw',
				'validate_callback' => function ( $param ) {
					return (bool) filter_var( $param, FILTER_VALIDATE_URL );
				},
			],
		],
	] );
} );

function b35_link_preview_fetch( WP_REST_Request $request ): WP_REST_Response|WP_Error {
	$url       = $request->get_param( 'url' );
	$cache_key = 'b35_lp_' . md5( $url );

	$cached = get_transient( $cache_key );
	if ( false !== $cached ) {
		return rest_ensure_response( $cached );
	}

	$response = wp_remote_get( $url, [
		'timeout'    => 10,
		'user-agent' => 'Mozilla/5.0 (compatible; WordPress/' . get_bloginfo( 'version' ) . '; +' . get_bloginfo( 'url' ) . ')',
		'headers'    => [ 'Accept' => 'text/html,application/xhtml+xml' ],
	] );

	if ( is_wp_error( $response ) ) {
		return new WP_Error( 'fetch_failed', $response->get_error_message(), [ 'status' => 502 ] );
	}

	$code = wp_remote_retrieve_response_code( $response );
	if ( $code < 200 || $code >= 400 ) {
		return new WP_Error( 'bad_response', "Remote server returned HTTP $code.", [ 'status' => 502 ] );
	}

	$html = wp_remote_retrieve_body( $response );
	$data = b35_parse_link_meta( $html, $url );

	set_transient( $cache_key, $data, DAY_IN_SECONDS );

	return rest_ensure_response( $data );
}

function b35_parse_link_meta( string $html, string $url ): array {
	$parsed = wp_parse_url( $url );
	$domain = isset( $parsed['host'] ) ? preg_replace( '/^www\./', '', $parsed['host'] ) : '';

	$data = [
		'url'         => $url,
		'domain'      => $domain,
		'title'       => '',
		'description' => '',
		'image'       => '',
	];

	libxml_use_internal_errors( true );
	$doc = new DOMDocument();
	$doc->loadHTML( mb_convert_encoding( $html, 'HTML-ENTITIES', 'UTF-8' ) );
	libxml_clear_errors();

	// OG / Twitter meta tags
	foreach ( $doc->getElementsByTagName( 'meta' ) as $meta ) {
		$prop    = $meta->getAttribute( 'property' ) ?: $meta->getAttribute( 'name' );
		$content = trim( $meta->getAttribute( 'content' ) );

		if ( ! $content ) {
			continue;
		}

		switch ( $prop ) {
			case 'og:title':
			case 'twitter:title':
				if ( empty( $data['title'] ) ) {
					$data['title'] = $content;
				}
				break;
			case 'og:description':
			case 'twitter:description':
			case 'description':
				if ( empty( $data['description'] ) ) {
					$data['description'] = $content;
				}
				break;
			case 'og:image':
			case 'twitter:image':
			case 'twitter:image:src':
				if ( empty( $data['image'] ) ) {
					$data['image'] = $content;
				}
				break;
		}
	}

	// Fallback: <title> element
	if ( empty( $data['title'] ) ) {
		$titles = $doc->getElementsByTagName( 'title' );
		if ( $titles->length > 0 ) {
			$data['title'] = trim( $titles->item( 0 )->textContent );
		}
	}

	// Truncate description
	if ( mb_strlen( $data['description'] ) > 200 ) {
		$data['description'] = mb_substr( $data['description'], 0, 197 ) . '…';
	}

	return $data;
}
