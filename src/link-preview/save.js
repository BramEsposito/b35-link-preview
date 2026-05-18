import { useBlockProps } from '@wordpress/block-editor';

export default function save( { attributes } ) {
	const { url, title, description, image, domain, size } = attributes;

	if ( ! url || ! title ) {
		return null;
	}

	const blockProps = useBlockProps.save( {
		className: `wp-block-b35-link-preview is-${ size }`,
	} );

	const showImage = size !== 'small' && image;
	const showDescription = size !== 'small' && description;

	return (
		<div { ...blockProps }>
			<a
				className="b35-link-preview__card"
				href={ url }
				target="_blank"
				rel="noopener noreferrer"
			>
				{ showImage && (
					<div
						className="b35-link-preview__image"
						style={ { backgroundImage: `url(${ image })` } }
						aria-hidden="true"
					/>
				) }
				<div className="b35-link-preview__body">
					{ domain && (
						<span className="b35-link-preview__domain">{ domain }</span>
					) }
					<strong className="b35-link-preview__title">{ title }</strong>
					{ showDescription && (
						<p className="b35-link-preview__description">{ description }</p>
					) }
				</div>
			</a>
		</div>
	);
}
