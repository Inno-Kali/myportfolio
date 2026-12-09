<<<<<<< HEAD
(function () {
	'use strict';

	var storageKey = 'rezumeSiteContentV1';
	var categories = {
		'Logo & Brands': 'logo-brands',
		'Flyers': 'flyers',
		'Typography': 'typography',
		'Packaging': 'packaging',
		'Mockups': 'mockups',
		'Web Design': 'web-design',
		'Mobile App Design': 'mobile-app-design'
	};

	function element(tag, className, text) {
		var node = document.createElement(tag);
		if (className) node.className = className;
		if (text !== undefined) node.textContent = text;
		return node;
	}

	function safeImageSource(value) {
		return typeof value === 'string' && /^(https?:\/\/|\/|images\/|data:image\/)/i.test(value);
	}

	function safeLink(value) {
		return typeof value === 'string' && /^(https?:\/\/|\/|#)/i.test(value);
	}

	function renderPortfolio(items) {
		var grid = document.querySelector('#section-portfolio .grid');
		if (!grid || !Array.isArray(items)) return;
		grid.textContent = '';

		items.forEach(function (item) {
			var filter = categories[item.category];
			if (!filter || !item.title || !safeImageSource(item.image)) return;

			var card = element('div', 'single-portfolio col-sm-4 all ' + filter);
			var relative = element('div', 'relative');
			var thumb = element('div', 'thumb');
			thumb.appendChild(element('div', 'overlay overlay-bg'));
			var image = element('img', 'image img-fluid');
			image.src = item.image;
			image.alt = item.alt || item.title;
			image.loading = 'lazy';
			thumb.appendChild(image);
			relative.appendChild(thumb);

			var imageLink = element('a', 'img-pop-up');
			imageLink.href = item.image;
			var middle = element('div', 'middle');
			middle.appendChild(element('div', 'text align-self-center d-flex', 'View project'));
			imageLink.appendChild(middle);
			relative.appendChild(imageLink);
			card.appendChild(relative);

			var inner = element('div', 'p-inner');
			inner.appendChild(element('h4', '', item.title));
			inner.appendChild(element('div', 'cat', item.category));
			card.appendChild(inner);
			grid.appendChild(card);
		});

		if (window.jQuery && window.jQuery.fn.isotope) {
			var $grid = window.jQuery(grid);
			if ($grid.data('isotope')) {
				$grid.isotope('reloadItems').isotope();
			}
		}
	}

	function renderTestimonials(items) {
		var section = document.getElementById('section-testimonials');
		var container = document.getElementById('client-testimonials');
		if (!section || !container || !Array.isArray(items)) return;
		container.textContent = '';
		section.hidden = items.length === 0;

		items.forEach(function (item) {
			if (!item.quote || !item.name) return;
			var column = element('div', 'col-md-6 col-lg-4 mb-4');
			var card = element('blockquote', 'testimonial-card');
			card.appendChild(element('p', 'mb-4', item.quote));
			var attribution = element('footer', 'testimonial-attribution');
			if (safeImageSource(item.image)) {
				var image = element('img', 'testimonial-image');
				image.src = item.image;
				image.alt = item.name;
				attribution.appendChild(image);
			}
			var identity = element('div');
			identity.appendChild(element('strong', 'd-block', item.name));
			if (item.role) identity.appendChild(element('span', '', item.role));
			attribution.appendChild(identity);
			card.appendChild(attribution);
			column.appendChild(card);
			container.appendChild(column);
		});
	}

	function renderBlog(items) {
		var container = document.getElementById('medium-posts');
		if (!container || !Array.isArray(items)) return;
		container.textContent = '';

		items.forEach(function (item) {
			if (!item.title || !safeImageSource(item.image)) return;
			var column = element('div', 'col-sm-6 col-lg-4 mb-4');
			var entry = element('div', 'blog-entry');
			var imageLink = element('a');
			imageLink.href = safeLink(item.url) ? item.url : '#';
			var image = element('img', 'img-fluid');
			image.src = item.image;
			image.alt = item.title;
			image.loading = 'lazy';
			imageLink.appendChild(image);
			entry.appendChild(imageLink);

			var text = element('div', 'blog-entry-text');
			var heading = element('h3');
			var titleLink = element('a', '', item.title);
			titleLink.href = safeLink(item.url) ? item.url : '#';
			heading.appendChild(titleLink);
			text.appendChild(heading);
			text.appendChild(element('p', 'mb-4', item.excerpt || ''));

			var meta = element('div', 'meta');
			if (item.date) {
				var date = element('a');
				date.href = safeLink(item.url) ? item.url : '#';
				var calendar = element('span', 'icon-calendar');
				date.appendChild(calendar);
				date.appendChild(document.createTextNode(' ' + item.date));
				meta.appendChild(date);
			}
			if (item.comments) {
				var comments = element('a');
				comments.href = safeLink(item.url) ? item.url : '#';
				comments.appendChild(element('span', 'icon-bubble'));
				comments.appendChild(document.createTextNode(' ' + item.comments));
				meta.appendChild(comments);
			}
			text.appendChild(meta);
			entry.appendChild(text);
			column.appendChild(entry);
			container.appendChild(column);
		});
	}

	function render(content) {
		renderPortfolio(content.portfolio);
		renderTestimonials(content.testimonials);
		renderBlog(content.blog);
	}

	function loadContent() {
		var saved;
		try {
			saved = window.localStorage.getItem(storageKey);
		} catch (error) {
			console.error('Unable to read saved site content.', error);
		}
		if (saved) {
			try {
				render(JSON.parse(saved));
				return;
			} catch (error) {
				console.error('Saved site content is invalid; loading the published content.', error);
			}
		}

		fetch('content.json', { cache: 'no-store' })
			.then(function (response) {
				if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
				return response.json();
			})
			.then(render)
			.catch(function (error) {
				console.error('Unable to load managed site content.', error);
			});
	}

	window.addEventListener('storage', function (event) {
		if (event.key !== storageKey) return;
		if (!event.newValue) {
			window.location.reload();
			return;
		}
		try {
			render(JSON.parse(event.newValue));
		} catch (error) {
			console.error('Updated site content is invalid.', error);
		}
	});

	loadContent();
}());
=======
(function () {
	'use strict';

	var storageKey = 'rezumeSiteContentV1';
	var categories = {
		'Logo & Brands': 'logo-brands',
		'Flyers': 'flyers',
		'Typography': 'typography',
		'Packaging': 'packaging',
		'Mockups': 'mockups',
		'Web Design': 'web-design',
		'Mobile App Design': 'mobile-app-design'
	};

	function element(tag, className, text) {
		var node = document.createElement(tag);
		if (className) node.className = className;
		if (text !== undefined) node.textContent = text;
		return node;
	}

	function safeImageSource(value) {
		return typeof value === 'string' && /^(https?:\/\/|\/|images\/|data:image\/)/i.test(value);
	}

	function safeLink(value) {
		return typeof value === 'string' && /^(https?:\/\/|\/|#)/i.test(value);
	}

	function renderPortfolio(items) {
		var grid = document.querySelector('#section-portfolio .grid');
		if (!grid || !Array.isArray(items)) return;
		grid.textContent = '';

		items.forEach(function (item) {
			var filter = categories[item.category];
			if (!filter || !item.title || !safeImageSource(item.image)) return;

			var card = element('div', 'single-portfolio col-sm-4 all ' + filter);
			var relative = element('div', 'relative');
			var thumb = element('div', 'thumb');
			thumb.appendChild(element('div', 'overlay overlay-bg'));
			var image = element('img', 'image img-fluid');
			image.src = item.image;
			image.alt = item.alt || item.title;
			image.loading = 'lazy';
			thumb.appendChild(image);
			relative.appendChild(thumb);

			var imageLink = element('a', 'img-pop-up');
			imageLink.href = item.image;
			var middle = element('div', 'middle');
			middle.appendChild(element('div', 'text align-self-center d-flex', 'View project'));
			imageLink.appendChild(middle);
			relative.appendChild(imageLink);
			card.appendChild(relative);

			var inner = element('div', 'p-inner');
			inner.appendChild(element('h4', '', item.title));
			inner.appendChild(element('div', 'cat', item.category));
			card.appendChild(inner);
			grid.appendChild(card);
		});

		if (window.jQuery && window.jQuery.fn.isotope) {
			var $grid = window.jQuery(grid);
			if ($grid.data('isotope')) {
				$grid.isotope('reloadItems').isotope();
			}
		}
	}

	function renderTestimonials(items) {
		var section = document.getElementById('section-testimonials');
		var container = document.getElementById('client-testimonials');
		if (!section || !container || !Array.isArray(items)) return;
		container.textContent = '';
		section.hidden = items.length === 0;

		items.forEach(function (item) {
			if (!item.quote || !item.name) return;
			var column = element('div', 'col-md-6 col-lg-4 mb-4');
			var card = element('blockquote', 'testimonial-card');
			card.appendChild(element('p', 'mb-4', item.quote));
			var attribution = element('footer', 'testimonial-attribution');
			if (safeImageSource(item.image)) {
				var image = element('img', 'testimonial-image');
				image.src = item.image;
				image.alt = item.name;
				attribution.appendChild(image);
			}
			var identity = element('div');
			identity.appendChild(element('strong', 'd-block', item.name));
			if (item.role) identity.appendChild(element('span', '', item.role));
			attribution.appendChild(identity);
			card.appendChild(attribution);
			column.appendChild(card);
			container.appendChild(column);
		});
	}

	function renderBlog(items) {
		var container = document.getElementById('medium-posts');
		if (!container || !Array.isArray(items)) return;
		container.textContent = '';

		items.forEach(function (item) {
			if (!item.title || !safeImageSource(item.image)) return;
			var column = element('div', 'col-sm-6 col-lg-4 mb-4');
			var entry = element('div', 'blog-entry');
			var imageLink = element('a');
			imageLink.href = safeLink(item.url) ? item.url : '#';
			var image = element('img', 'img-fluid');
			image.src = item.image;
			image.alt = item.title;
			image.loading = 'lazy';
			imageLink.appendChild(image);
			entry.appendChild(imageLink);

			var text = element('div', 'blog-entry-text');
			var heading = element('h3');
			var titleLink = element('a', '', item.title);
			titleLink.href = safeLink(item.url) ? item.url : '#';
			heading.appendChild(titleLink);
			text.appendChild(heading);
			text.appendChild(element('p', 'mb-4', item.excerpt || ''));

			var meta = element('div', 'meta');
			if (item.date) {
				var date = element('a');
				date.href = safeLink(item.url) ? item.url : '#';
				var calendar = element('span', 'icon-calendar');
				date.appendChild(calendar);
				date.appendChild(document.createTextNode(' ' + item.date));
				meta.appendChild(date);
			}
			if (item.comments) {
				var comments = element('a');
				comments.href = safeLink(item.url) ? item.url : '#';
				comments.appendChild(element('span', 'icon-bubble'));
				comments.appendChild(document.createTextNode(' ' + item.comments));
				meta.appendChild(comments);
			}
			text.appendChild(meta);
			entry.appendChild(text);
			column.appendChild(entry);
			container.appendChild(column);
		});
	}

	function render(content) {
		renderPortfolio(content.portfolio);
		renderTestimonials(content.testimonials);
		renderBlog(content.blog);
	}

	function loadContent() {
		var saved;
		try {
			saved = window.localStorage.getItem(storageKey);
		} catch (error) {
			console.error('Unable to read saved site content.', error);
		}
		if (saved) {
			try {
				render(JSON.parse(saved));
				return;
			} catch (error) {
				console.error('Saved site content is invalid; loading the published content.', error);
			}
		}

		fetch('content.json', { cache: 'no-store' })
			.then(function (response) {
				if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
				return response.json();
			})
			.then(render)
			.catch(function (error) {
				console.error('Unable to load managed site content.', error);
			});
	}

	window.addEventListener('storage', function (event) {
		if (event.key !== storageKey) return;
		if (!event.newValue) {
			window.location.reload();
			return;
		}
		try {
			render(JSON.parse(event.newValue));
		} catch (error) {
			console.error('Updated site content is invalid.', error);
		}
	});

	loadContent();
}());
>>>>>>> 92e6a38 (Updated commit)
