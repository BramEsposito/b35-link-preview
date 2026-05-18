import { useState } from '@wordpress/element';
import { useBlockProps, InspectorControls, BlockControls } from '@wordpress/block-editor';
import { Button, TextControl, Spinner, Notice, PanelBody, SelectControl, ToolbarDropdownMenu } from '@wordpress/components';
import { stretchWide } from '@wordpress/icons';
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';

const SIZE_OPTIONS = [
	{ label: 'Small — title only', value: 'small' },
	{ label: 'Large — image left, text right', value: 'large' },
	{ label: 'Extra large — image above', value: 'xlarge' },
];

export default function Edit( { attributes, setAttributes } ) {
	const { url, title, description, image, domain, size } = attributes;
	const [ inputUrl, setInputUrl ] = useState( url || '' );
	const [ loading, setLoading ] = useState( false );
	const [ error, setError ] = useState( '' );

	const blockProps = useBlockProps( {
		className: `wp-block-b35-link-preview is-${ size }`,
	} );

	async function fetchPreview() {
		if ( ! inputUrl ) return;
		setLoading( true );
		setError( '' );
		try {
			const data = await apiFetch( {
				path: addQueryArgs( '/b35/v1/link-preview', { url: inputUrl } ),
			} );
			setAttributes( {
				url: data.url,
				title: data.title,
				description: data.description,
				image: data.image,
				domain: data.domain,
			} );
		} catch ( err ) {
			setError( err.message || 'Could not fetch preview. Check the URL and try again.' );
		} finally {
			setLoading( false );
		}
	}

	const hasPreview = url && title;
	const showImage = size !== 'small' && image;
	const showDescription = size !== 'small' && description;

	return (
		<>
			<BlockControls>
				<ToolbarDropdownMenu
					icon={ stretchWide }
					label="Preview size"
					controls={ SIZE_OPTIONS.map( ( option ) => ( {
						title: option.label,
						isActive: size === option.value,
						onClick: () => setAttributes( { size: option.value } ),
					} ) ) }
				/>
			</BlockControls>

			<InspectorControls>
				<PanelBody title="Display">
					<SelectControl
						label="Preview size"
						value={ size }
						options={ SIZE_OPTIONS }
						onChange={ ( value ) => setAttributes( { size: value } ) }
						__nextHasNoMarginBottom
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="b35-link-preview__toolbar">
					<TextControl
						value={ inputUrl }
						onChange={ setInputUrl }
						placeholder="https://example.com"
						hideLabelFromVision
						label="URL"
						onKeyDown={ ( e ) => e.key === 'Enter' && fetchPreview() }
						__nextHasNoMarginBottom
					/>
					<Button
						variant="secondary"
						onClick={ fetchPreview }
						disabled={ loading || ! inputUrl }
						style={ { flexShrink: 0 } }
					>
						{ loading ? <Spinner /> : 'Fetch Preview' }
					</Button>
				</div>

				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }

				{ hasPreview && (
					<div className="b35-link-preview__card">
						{ showImage && (
							<div
								className="b35-link-preview__image"
								style={ { backgroundImage: `url(${ image })` } }
								aria-hidden="true"
							/>
						) }
						<div className="b35-link-preview__body">
							<span className="b35-link-preview__domain">{ domain }</span>
							<strong className="b35-link-preview__title">{ title }</strong>
							{ showDescription && (
								<p className="b35-link-preview__description">{ description }</p>
							) }
						</div>
					</div>
				) }
			</div>
		</>
	);
}
