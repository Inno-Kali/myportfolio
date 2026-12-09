<<<<<<< HEAD
(function () {
	'use strict';

	var storageKey = 'rezumeSiteContentV1';
	var categories = ['Logo & Brands', 'Flyers', 'Typography', 'Packaging', 'Mockups', 'Web Design', 'Mobile App Design'];
	var typeLabels = {
		portfolio: 'Featured Portfolio',
		testimonials: 'Client Testimonials',
		blog: 'Blog on Medium'
	};
	var schemas = {
		portfolio: [
			{ key: 'title', label: 'Project title', required: true },
			{ key: 'category', label: 'Category', type: 'select', options: categories, required: true },
			{ key: 'image', label: 'Image file or path', type: 'image', required: true, help: 'Choose a path such as images/flyers/flyer-1.jpg, or upload an image up to 1 MB.' },
			{ key: 'alt', label: 'Image description', required: true }
		],
		testimonials: [
			{ key: 'name', label: 'Client name', required: true },
			{ key: 'role', label: 'Role or company' },
			{ key: 'quote', label: 'Testimonial', type: 'textarea', required: true },
			{ key: 'image', label: 'Portrait file or path', type: 'image', help: 'Optional. Choose a project path or upload an image up to 1 MB.' }
		],
		blog: [
			{ key: 'title', label: 'Article title', required: true },
			{ key: 'excerpt', label: 'Article summary', type: 'textarea' },
			{ key: 'date', label: 'Publication date' },
			{ key: 'comments', label: 'Comments label' },
			{ key: 'image', label: 'Article image file or path', type: 'image', required: true, help: 'Choose a path such as images/post_1.jpg, or upload an image up to 1 MB.' },
			{ key: 'url', label: 'Medium article URL', type: 'url' }
		]
	};
	var data = null;
	var activeType = 'portfolio';
	var editingIndex = null;

	var list = document.getElementById('item-list');
	var form = document.getElementById('editor');
	var fields = document.getElementById('fields');
	var status = document.getElementById('status');
	var sectionTitle = document.getElementById('section-title');

	function showStatus(message, kind) {
		status.textContent = message;
		status.dataset.kind = kind || '';
	}

	function validContent(value) {
		return value && Array.isArray(value.portfolio) && Array.isArray(value.testimonials) && Array.isArray(value.blog);
	}

	function saveData(value) {
		try {
			window.localStorage.setItem(storageKey, JSON.stringify(value));
		} catch (error) {
			console.error('Unable to save site content in browser storage.', error);
			showStatus('Could not save in this browser. The browser storage limit may have been reached; use smaller images or export/import the JSON file.', 'error');
			return false;
		}
		data = value;
		render();
		showStatus('Saved in this browser. Export the JSON file to publish the changes.', 'success');
		return true;
	}

	function createField(schema, value) {
		var wrapper = document.createElement('div');
		wrapper.className = 'field' + (schema.type === 'textarea' || schema.type === 'image' ? ' field-wide' : '');
		var label = document.createElement('label');
		label.htmlFor = 'field-' + schema.key;
		label.textContent = schema.label + (schema.required ? ' *' : '');
		wrapper.appendChild(label);

		var input;
		if (schema.type === 'textarea') {
			input = document.createElement('textarea');
		} else if (schema.type === 'select') {
			input = document.createElement('select');
			schema.options.forEach(function (option) {
				var choice = document.createElement('option');
				choice.value = option;
				choice.textContent = option;
				input.appendChild(choice);
			});
		} else {
			input = document.createElement('input');
			input.type = schema.type === 'url' ? 'url' : 'text';
		}
		input.id = 'field-' + schema.key;
		input.name = schema.key;
		input.value = value || '';
		if (schema.required) input.required = true;
		wrapper.appendChild(input);

		if (schema.type === 'image') {
			var upload = document.createElement('input');
			upload.type = 'file';
			upload.accept = 'image/*';
			upload.setAttribute('aria-label', 'Upload ' + schema.label.toLowerCase());
			upload.addEventListener('change', function () {
				var file = upload.files && upload.files[0];
				if (!file) return;
				if (file.size > 1024 * 1024) {
					upload.value = '';
					showStatus('Image uploads must be 1 MB or smaller. You can instead enter a path to an image in the project.', 'error');
					return;
				}
				var reader = new FileReader();
				reader.onload = function () {
					input.value = reader.result;
					showStatus('Image ready. Save the item to keep it in this browser.', '');
				};
				reader.onerror = function () {
					showStatus('The selected image could not be read.', 'error');
				};
				reader.readAsDataURL(file);
			});
			wrapper.appendChild(upload);
		}

		if (schema.help) {
			var help = document.createElement('small');
			help.className = 'field-help';
			help.textContent = schema.help;
			wrapper.appendChild(help);
		}
		return wrapper;
	}

	function openEditor(item) {
		editingIndex = item ? item.index : null;
		var value = item ? item.value : {};
		fields.textContent = '';
		schemas[activeType].forEach(function (schema) {
			fields.appendChild(createField(schema, value[schema.key]));
		});
		document.getElementById('editor-title').textContent = editingIndex === null ? 'Add item' : 'Edit item';
		form.hidden = false;
		form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		fields.querySelector('input, textarea, select').focus();
	}

	function closeEditor() {
		form.hidden = true;
		form.reset();
		fields.textContent = '';
		editingIndex = null;
	}

	function getItemLabel(item) {
		return item.title || item.name || 'Untitled item';
	}

	function getItemDescription(item) {
		if (activeType === 'portfolio') return item.category || '';
		if (activeType === 'testimonials') return item.role || item.quote || '';
		return item.date || item.url || '';
	}

	function render() {
		sectionTitle.textContent = typeLabels[activeType];
		document.querySelectorAll('.type-button').forEach(function (button) {
			button.setAttribute('aria-pressed', String(button.dataset.type === activeType));
			button.querySelector('.count').textContent = data ? '(' + data[button.dataset.type].length + ')' : '';
		});
		list.textContent = '';
		if (!data || !data[activeType].length) {
			var empty = document.createElement('li');
			empty.className = 'empty';
			empty.textContent = 'No items yet. Select “Add new” to create one.';
			list.appendChild(empty);
			return;
		}

		data[activeType].forEach(function (item, index) {
			var row = document.createElement('li');
			row.className = 'list-item';
			var summary = document.createElement('div');
			var title = document.createElement('strong');
			title.textContent = getItemLabel(item);
			summary.appendChild(title);
			var description = document.createElement('small');
			description.textContent = getItemDescription(item);
			summary.appendChild(description);
			row.appendChild(summary);

			var actions = document.createElement('div');
			actions.className = 'item-actions';
			var edit = document.createElement('button');
			edit.type = 'button';
			edit.className = 'button-secondary';
			edit.textContent = 'Edit';
			edit.addEventListener('click', function () {
				openEditor({ index: index, value: item });
			});
			actions.appendChild(edit);
			var remove = document.createElement('button');
			remove.type = 'button';
			remove.className = 'button-danger';
			remove.textContent = 'Delete';
			remove.addEventListener('click', function () {
				if (!window.confirm('Delete "' + getItemLabel(item) + '"?')) return;
				var updated = JSON.parse(JSON.stringify(data));
				updated[activeType].splice(index, 1);
				closeEditor();
				saveData(updated);
			});
			actions.appendChild(remove);
			row.appendChild(actions);
			list.appendChild(row);
		});
	}

	function safeUrl(value, optional) {
		if (!value && optional) return true;
		return /^(https?:\/\/|\/|#|images\/|data:image\/)/i.test(value);
	}

	form.addEventListener('submit', function (event) {
		event.preventDefault();
		var item = {};
		schemas[activeType].forEach(function (schema) {
			item[schema.key] = String(form.elements[schema.key].value || '').trim();
		});
		if (activeType === 'blog' && !safeUrl(item.url, true)) {
			showStatus('Article URLs must start with http:// or https://.', 'error');
			return;
		}
		if (item.image && !safeUrl(item.image, false)) {
			showStatus('Image must be a project-relative path or an uploaded image.', 'error');
			return;
		}
		if (activeType === 'portfolio') item.alt = item.alt || item.title;
		var updated = JSON.parse(JSON.stringify(data));
		if (editingIndex === null) updated[activeType].push(item);
		else updated[activeType][editingIndex] = item;
		if (saveData(updated)) closeEditor();
	});

	document.querySelectorAll('.type-button').forEach(function (button) {
		button.addEventListener('click', function () {
			activeType = button.dataset.type;
			closeEditor();
			render();
			showStatus('', '');
		});
	});

	document.getElementById('add-item').addEventListener('click', function () {
		openEditor(null);
	});
	document.getElementById('cancel-edit').addEventListener('click', closeEditor);

	document.getElementById('export-data').addEventListener('click', function () {
		var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
		var link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = 'content.json';
		document.body.appendChild(link);
		link.click();
		link.remove();
		window.setTimeout(function () {
			URL.revokeObjectURL(link.href);
		}, 1000);
		showStatus('Exported content.json. Replace the project copy before publishing.', 'success');
	});

	document.getElementById('import-data').addEventListener('change', function (event) {
		var file = event.target.files && event.target.files[0];
		if (!file) return;
		var reader = new FileReader();
		reader.onload = function () {
			try {
				var imported = JSON.parse(reader.result);
				if (!validContent(imported)) throw new Error('JSON must contain portfolio, testimonials, and blog arrays.');
				if (!window.confirm('Replace all current content with the imported file?')) return;
				closeEditor();
				saveData(imported);
			} catch (error) {
				showStatus('Could not import JSON: ' + error.message, 'error');
			} finally {
				event.target.value = '';
			}
		};
		reader.onerror = function () {
			showStatus('The selected JSON file could not be read.', 'error');
			event.target.value = '';
		};
		reader.readAsText(file);
	});

	document.getElementById('reset-data').addEventListener('click', function () {
		if (!window.confirm('Discard browser-saved changes and reload the published content.json?')) return;
		fetch('content.json', { cache: 'no-store' })
			.then(function (response) {
				if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
				return response.json();
			})
			.then(function (published) {
				if (!validContent(published)) throw new Error('content.json has an invalid format.');
				window.localStorage.removeItem(storageKey);
				data = published;
				closeEditor();
				render();
				showStatus('Browser changes discarded. Showing the published content.', 'success');
			})
			.catch(function (error) {
				console.error('Unable to reset to published content.', error);
				showStatus('Could not reset: ' + error.message, 'error');
			});
	});

	function initialize() {
		try {
			var saved = window.localStorage.getItem(storageKey);
			if (saved) {
				var parsed = JSON.parse(saved);
				if (!validContent(parsed)) throw new Error('Saved browser content has an invalid format.');
				data = parsed;
				render();
				return;
			}
		} catch (error) {
			console.error('Unable to load saved content.', error);
			showStatus('Saved content could not be loaded: ' + error.message, 'error');
		}
		fetch('content.json', { cache: 'no-store' })
			.then(function (response) {
				if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
				return response.json();
			})
			.then(function (published) {
				if (!validContent(published)) throw new Error('content.json has an invalid format.');
				data = published;
				render();
			})
			.catch(function (error) {
				console.error('Unable to initialize the content manager.', error);
				showStatus('Content could not be loaded. Open the site through a local web server and try again. ' + error.message, 'error');
			});
	}

	initialize();
}());
=======
(function () {
	'use strict';

	var storageKey = 'rezumeSiteContentV1';
	var categories = ['Logo & Brands', 'Flyers', 'Typography', 'Packaging', 'Mockups', 'Web Design', 'Mobile App Design'];
	var typeLabels = {
		portfolio: 'Featured Portfolio',
		testimonials: 'Client Testimonials',
		blog: 'Blog on Medium'
	};
	var schemas = {
		portfolio: [
			{ key: 'title', label: 'Project title', required: true },
			{ key: 'category', label: 'Category', type: 'select', options: categories, required: true },
			{ key: 'image', label: 'Image file or path', type: 'image', required: true, help: 'Choose a path such as images/flyers/flyer-1.jpg, or upload an image up to 1 MB.' },
			{ key: 'alt', label: 'Image description', required: true }
		],
		testimonials: [
			{ key: 'name', label: 'Client name', required: true },
			{ key: 'role', label: 'Role or company' },
			{ key: 'quote', label: 'Testimonial', type: 'textarea', required: true },
			{ key: 'image', label: 'Portrait file or path', type: 'image', help: 'Optional. Choose a project path or upload an image up to 1 MB.' }
		],
		blog: [
			{ key: 'title', label: 'Article title', required: true },
			{ key: 'excerpt', label: 'Article summary', type: 'textarea' },
			{ key: 'date', label: 'Publication date' },
			{ key: 'comments', label: 'Comments label' },
			{ key: 'image', label: 'Article image file or path', type: 'image', required: true, help: 'Choose a path such as images/post_1.jpg, or upload an image up to 1 MB.' },
			{ key: 'url', label: 'Medium article URL', type: 'url' }
		]
	};
	var data = null;
	var activeType = 'portfolio';
	var editingIndex = null;

	var list = document.getElementById('item-list');
	var form = document.getElementById('editor');
	var fields = document.getElementById('fields');
	var status = document.getElementById('status');
	var sectionTitle = document.getElementById('section-title');

	function showStatus(message, kind) {
		status.textContent = message;
		status.dataset.kind = kind || '';
	}

	function validContent(value) {
		return value && Array.isArray(value.portfolio) && Array.isArray(value.testimonials) && Array.isArray(value.blog);
	}

	function saveData(value) {
		try {
			window.localStorage.setItem(storageKey, JSON.stringify(value));
		} catch (error) {
			console.error('Unable to save site content in browser storage.', error);
			showStatus('Could not save in this browser. The browser storage limit may have been reached; use smaller images or export/import the JSON file.', 'error');
			return false;
		}
		data = value;
		render();
		showStatus('Saved in this browser. Export the JSON file to publish the changes.', 'success');
		return true;
	}

	function createField(schema, value) {
		var wrapper = document.createElement('div');
		wrapper.className = 'field' + (schema.type === 'textarea' || schema.type === 'image' ? ' field-wide' : '');
		var label = document.createElement('label');
		label.htmlFor = 'field-' + schema.key;
		label.textContent = schema.label + (schema.required ? ' *' : '');
		wrapper.appendChild(label);

		var input;
		if (schema.type === 'textarea') {
			input = document.createElement('textarea');
		} else if (schema.type === 'select') {
			input = document.createElement('select');
			schema.options.forEach(function (option) {
				var choice = document.createElement('option');
				choice.value = option;
				choice.textContent = option;
				input.appendChild(choice);
			});
		} else {
			input = document.createElement('input');
			input.type = schema.type === 'url' ? 'url' : 'text';
		}
		input.id = 'field-' + schema.key;
		input.name = schema.key;
		input.value = value || '';
		if (schema.required) input.required = true;
		wrapper.appendChild(input);

		if (schema.type === 'image') {
			var upload = document.createElement('input');
			upload.type = 'file';
			upload.accept = 'image/*';
			upload.setAttribute('aria-label', 'Upload ' + schema.label.toLowerCase());
			upload.addEventListener('change', function () {
				var file = upload.files && upload.files[0];
				if (!file) return;
				if (file.size > 1024 * 1024) {
					upload.value = '';
					showStatus('Image uploads must be 1 MB or smaller. You can instead enter a path to an image in the project.', 'error');
					return;
				}
				var reader = new FileReader();
				reader.onload = function () {
					input.value = reader.result;
					showStatus('Image ready. Save the item to keep it in this browser.', '');
				};
				reader.onerror = function () {
					showStatus('The selected image could not be read.', 'error');
				};
				reader.readAsDataURL(file);
			});
			wrapper.appendChild(upload);
		}

		if (schema.help) {
			var help = document.createElement('small');
			help.className = 'field-help';
			help.textContent = schema.help;
			wrapper.appendChild(help);
		}
		return wrapper;
	}

	function openEditor(item) {
		editingIndex = item ? item.index : null;
		var value = item ? item.value : {};
		fields.textContent = '';
		schemas[activeType].forEach(function (schema) {
			fields.appendChild(createField(schema, value[schema.key]));
		});
		document.getElementById('editor-title').textContent = editingIndex === null ? 'Add item' : 'Edit item';
		form.hidden = false;
		form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		fields.querySelector('input, textarea, select').focus();
	}

	function closeEditor() {
		form.hidden = true;
		form.reset();
		fields.textContent = '';
		editingIndex = null;
	}

	function getItemLabel(item) {
		return item.title || item.name || 'Untitled item';
	}

	function getItemDescription(item) {
		if (activeType === 'portfolio') return item.category || '';
		if (activeType === 'testimonials') return item.role || item.quote || '';
		return item.date || item.url || '';
	}

	function render() {
		sectionTitle.textContent = typeLabels[activeType];
		document.querySelectorAll('.type-button').forEach(function (button) {
			button.setAttribute('aria-pressed', String(button.dataset.type === activeType));
			button.querySelector('.count').textContent = data ? '(' + data[button.dataset.type].length + ')' : '';
		});
		list.textContent = '';
		if (!data || !data[activeType].length) {
			var empty = document.createElement('li');
			empty.className = 'empty';
			empty.textContent = 'No items yet. Select “Add new” to create one.';
			list.appendChild(empty);
			return;
		}

		data[activeType].forEach(function (item, index) {
			var row = document.createElement('li');
			row.className = 'list-item';
			var summary = document.createElement('div');
			var title = document.createElement('strong');
			title.textContent = getItemLabel(item);
			summary.appendChild(title);
			var description = document.createElement('small');
			description.textContent = getItemDescription(item);
			summary.appendChild(description);
			row.appendChild(summary);

			var actions = document.createElement('div');
			actions.className = 'item-actions';
			var edit = document.createElement('button');
			edit.type = 'button';
			edit.className = 'button-secondary';
			edit.textContent = 'Edit';
			edit.addEventListener('click', function () {
				openEditor({ index: index, value: item });
			});
			actions.appendChild(edit);
			var remove = document.createElement('button');
			remove.type = 'button';
			remove.className = 'button-danger';
			remove.textContent = 'Delete';
			remove.addEventListener('click', function () {
				if (!window.confirm('Delete "' + getItemLabel(item) + '"?')) return;
				var updated = JSON.parse(JSON.stringify(data));
				updated[activeType].splice(index, 1);
				closeEditor();
				saveData(updated);
			});
			actions.appendChild(remove);
			row.appendChild(actions);
			list.appendChild(row);
		});
	}

	function safeUrl(value, optional) {
		if (!value && optional) return true;
		return /^(https?:\/\/|\/|#|images\/|data:image\/)/i.test(value);
	}

	form.addEventListener('submit', function (event) {
		event.preventDefault();
		var item = {};
		schemas[activeType].forEach(function (schema) {
			item[schema.key] = String(form.elements[schema.key].value || '').trim();
		});
		if (activeType === 'blog' && !safeUrl(item.url, true)) {
			showStatus('Article URLs must start with http:// or https://.', 'error');
			return;
		}
		if (item.image && !safeUrl(item.image, false)) {
			showStatus('Image must be a project-relative path or an uploaded image.', 'error');
			return;
		}
		if (activeType === 'portfolio') item.alt = item.alt || item.title;
		var updated = JSON.parse(JSON.stringify(data));
		if (editingIndex === null) updated[activeType].push(item);
		else updated[activeType][editingIndex] = item;
		if (saveData(updated)) closeEditor();
	});

	document.querySelectorAll('.type-button').forEach(function (button) {
		button.addEventListener('click', function () {
			activeType = button.dataset.type;
			closeEditor();
			render();
			showStatus('', '');
		});
	});

	document.getElementById('add-item').addEventListener('click', function () {
		openEditor(null);
	});
	document.getElementById('cancel-edit').addEventListener('click', closeEditor);

	document.getElementById('export-data').addEventListener('click', function () {
		var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
		var link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = 'content.json';
		document.body.appendChild(link);
		link.click();
		link.remove();
		window.setTimeout(function () {
			URL.revokeObjectURL(link.href);
		}, 1000);
		showStatus('Exported content.json. Replace the project copy before publishing.', 'success');
	});

	document.getElementById('import-data').addEventListener('change', function (event) {
		var file = event.target.files && event.target.files[0];
		if (!file) return;
		var reader = new FileReader();
		reader.onload = function () {
			try {
				var imported = JSON.parse(reader.result);
				if (!validContent(imported)) throw new Error('JSON must contain portfolio, testimonials, and blog arrays.');
				if (!window.confirm('Replace all current content with the imported file?')) return;
				closeEditor();
				saveData(imported);
			} catch (error) {
				showStatus('Could not import JSON: ' + error.message, 'error');
			} finally {
				event.target.value = '';
			}
		};
		reader.onerror = function () {
			showStatus('The selected JSON file could not be read.', 'error');
			event.target.value = '';
		};
		reader.readAsText(file);
	});

	document.getElementById('reset-data').addEventListener('click', function () {
		if (!window.confirm('Discard browser-saved changes and reload the published content.json?')) return;
		fetch('content.json', { cache: 'no-store' })
			.then(function (response) {
				if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
				return response.json();
			})
			.then(function (published) {
				if (!validContent(published)) throw new Error('content.json has an invalid format.');
				window.localStorage.removeItem(storageKey);
				data = published;
				closeEditor();
				render();
				showStatus('Browser changes discarded. Showing the published content.', 'success');
			})
			.catch(function (error) {
				console.error('Unable to reset to published content.', error);
				showStatus('Could not reset: ' + error.message, 'error');
			});
	});

	function initialize() {
		try {
			var saved = window.localStorage.getItem(storageKey);
			if (saved) {
				var parsed = JSON.parse(saved);
				if (!validContent(parsed)) throw new Error('Saved browser content has an invalid format.');
				data = parsed;
				render();
				return;
			}
		} catch (error) {
			console.error('Unable to load saved content.', error);
			showStatus('Saved content could not be loaded: ' + error.message, 'error');
		}
		fetch('content.json', { cache: 'no-store' })
			.then(function (response) {
				if (!response.ok) throw new Error('Could not load content.json (' + response.status + ').');
				return response.json();
			})
			.then(function (published) {
				if (!validContent(published)) throw new Error('content.json has an invalid format.');
				data = published;
				render();
			})
			.catch(function (error) {
				console.error('Unable to initialize the content manager.', error);
				showStatus('Content could not be loaded. Open the site through a local web server and try again. ' + error.message, 'error');
			});
	}

	initialize();
}());
>>>>>>> 92e6a38 (Updated commit)
