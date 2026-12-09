<<<<<<< HEAD
(function () {
	'use strict';

	var authPanel = document.getElementById('admin-auth');
	var app = document.getElementById('admin-app');
	var form = document.getElementById('auth-form');
	var password = document.getElementById('admin-password');
	var confirmation = document.getElementById('confirm-password');
	var confirmationField = document.getElementById('confirm-password-field');
	var title = document.getElementById('auth-title');
	var description = document.getElementById('auth-description');
	var submit = document.getElementById('auth-submit');
	var status = document.getElementById('auth-status');
	var lockButton = document.getElementById('lock-admin');
	var setupRequired = false;
	var managerLoaded = false;

	function showMessage(message, kind) {
		status.textContent = message;
		status.dataset.kind = kind || '';
	}

	function setMode(isSetup) {
		title.textContent = isSetup ? 'Set admin password' : 'Admin sign in';
		description.textContent = isSetup
			? 'Create the admin password. It will be stored as a salted hash in the local SQLite database.'
			: 'Enter the single admin password to unlock content management. No username is required.';
		confirmationField.hidden = !isSetup;
		confirmation.required = isSetup;
		password.autocomplete = isSetup ? 'new-password' : 'current-password';
		confirmation.autocomplete = 'new-password';
		password.minLength = isSetup ? 12 : 1;
		confirmation.minLength = 12;
		submit.textContent = isSetup ? 'Set password' : 'Sign in';
	}

	function requestJson(url, body) {
		var options = {
			method: body ? 'POST' : 'GET',
			credentials: 'same-origin',
			headers: {}
		};
		if (body) {
			options.headers['Content-Type'] = 'application/json';
			options.body = JSON.stringify(body);
		}
		return fetch(url, options).then(function (response) {
			return response.json().catch(function () {
				throw new Error('The local server returned an invalid response.');
			}).then(function (result) {
				if (!response.ok) throw new Error(result.error || 'Request failed (' + response.status + ').');
				return result;
			});
		});
	}

	function loadManager() {
		if (managerLoaded) return;
		managerLoaded = true;
		authPanel.hidden = true;
		app.hidden = false;
		lockButton.hidden = false;
		var script = document.createElement('script');
		script.src = 'js/content-manager.js';
		script.onerror = function () {
			managerLoaded = false;
			app.hidden = true;
			authPanel.hidden = false;
			lockButton.hidden = true;
			showMessage('The content manager could not be loaded. Refresh the page and try again.', 'error');
		};
		document.body.appendChild(script);
	}

	form.addEventListener('submit', function (event) {
		event.preventDefault();
		showMessage('', '');
		var passwordValue = password.value;
		if (setupRequired && passwordValue.length < 12) {
			showMessage('Choose a password with at least 12 characters.', 'error');
			return;
		}
		if (setupRequired && passwordValue !== confirmation.value) {
			showMessage('The passwords do not match.', 'error');
			return;
		}

		submit.disabled = true;
		requestJson(setupRequired ? '/api/auth/setup' : '/api/auth/login', { password: passwordValue })
			.then(function () {
				password.value = '';
				confirmation.value = '';
				if (setupRequired) {
					setupRequired = false;
					setMode(false);
					showMessage('Password saved to the local database. Sign in to continue.', 'success');
					password.focus();
				} else {
					loadManager();
				}
			})
			.catch(function (error) {
				showMessage(error.message, 'error');
				password.value = '';
				password.focus();
			})
			.then(function () {
				submit.disabled = false;
			});
	});

	lockButton.addEventListener('click', function () {
		lockButton.disabled = true;
		requestJson('/api/auth/logout', {})
			.then(function () {
				window.location.reload();
			})
			.catch(function (error) {
				lockButton.disabled = false;
				showMessage('Could not end the session: ' + error.message, 'error');
			});
	});

	requestJson('/api/auth/status')
		.then(function (result) {
			setupRequired = !result.configured;
			setMode(setupRequired);
			if (setupRequired) {
				authPanel.hidden = false;
				password.focus();
				return null;
			}
			return requestJson('/api/auth/logout', {}).then(function () {
				authPanel.hidden = false;
				password.focus();
			});
		})
		.catch(function (error) {
			authPanel.hidden = false;
			setMode(false);
			showMessage('Cannot connect to the local authentication server. Start it with "node server.js". ' + error.message, 'error');
		});
}());
=======
(function () {
	'use strict';

	var authPanel = document.getElementById('admin-auth');
	var app = document.getElementById('admin-app');
	var form = document.getElementById('auth-form');
	var password = document.getElementById('admin-password');
	var confirmation = document.getElementById('confirm-password');
	var confirmationField = document.getElementById('confirm-password-field');
	var title = document.getElementById('auth-title');
	var description = document.getElementById('auth-description');
	var submit = document.getElementById('auth-submit');
	var status = document.getElementById('auth-status');
	var lockButton = document.getElementById('lock-admin');
	var setupRequired = false;
	var managerLoaded = false;

	function showMessage(message, kind) {
		status.textContent = message;
		status.dataset.kind = kind || '';
	}

	function setMode(isSetup) {
		title.textContent = isSetup ? 'Set admin password' : 'Admin sign in';
		description.textContent = isSetup
			? 'Create the admin password. It will be stored as a salted hash in the local SQLite database.'
			: 'Enter the single admin password to unlock content management. No username is required.';
		confirmationField.hidden = !isSetup;
		confirmation.required = isSetup;
		password.autocomplete = isSetup ? 'new-password' : 'current-password';
		confirmation.autocomplete = 'new-password';
		password.minLength = isSetup ? 12 : 1;
		confirmation.minLength = 12;
		submit.textContent = isSetup ? 'Set password' : 'Sign in';
	}

	function requestJson(url, body) {
		var options = {
			method: body ? 'POST' : 'GET',
			credentials: 'same-origin',
			headers: {}
		};
		if (body) {
			options.headers['Content-Type'] = 'application/json';
			options.body = JSON.stringify(body);
		}
		return fetch(url, options).then(function (response) {
			return response.json().catch(function () {
				throw new Error('The local server returned an invalid response.');
			}).then(function (result) {
				if (!response.ok) throw new Error(result.error || 'Request failed (' + response.status + ').');
				return result;
			});
		});
	}

	function loadManager() {
		if (managerLoaded) return;
		managerLoaded = true;
		authPanel.hidden = true;
		app.hidden = false;
		lockButton.hidden = false;
		var script = document.createElement('script');
		script.src = 'js/content-manager.js';
		script.onerror = function () {
			managerLoaded = false;
			app.hidden = true;
			authPanel.hidden = false;
			lockButton.hidden = true;
			showMessage('The content manager could not be loaded. Refresh the page and try again.', 'error');
		};
		document.body.appendChild(script);
	}

	form.addEventListener('submit', function (event) {
		event.preventDefault();
		showMessage('', '');
		var passwordValue = password.value;
		if (setupRequired && passwordValue.length < 12) {
			showMessage('Choose a password with at least 12 characters.', 'error');
			return;
		}
		if (setupRequired && passwordValue !== confirmation.value) {
			showMessage('The passwords do not match.', 'error');
			return;
		}

		submit.disabled = true;
		requestJson(setupRequired ? '/api/auth/setup' : '/api/auth/login', { password: passwordValue })
			.then(function () {
				password.value = '';
				confirmation.value = '';
				if (setupRequired) {
					setupRequired = false;
					setMode(false);
					showMessage('Password saved to the local database. Sign in to continue.', 'success');
					password.focus();
				} else {
					loadManager();
				}
			})
			.catch(function (error) {
				showMessage(error.message, 'error');
				password.value = '';
				password.focus();
			})
			.then(function () {
				submit.disabled = false;
			});
	});

	lockButton.addEventListener('click', function () {
		lockButton.disabled = true;
		requestJson('/api/auth/logout', {})
			.then(function () {
				window.location.reload();
			})
			.catch(function (error) {
				lockButton.disabled = false;
				showMessage('Could not end the session: ' + error.message, 'error');
			});
	});

	requestJson('/api/auth/status')
		.then(function (result) {
			setupRequired = !result.configured;
			setMode(setupRequired);
			if (setupRequired) {
				authPanel.hidden = false;
				password.focus();
				return null;
			}
			return requestJson('/api/auth/logout', {}).then(function () {
				authPanel.hidden = false;
				password.focus();
			});
		})
		.catch(function (error) {
			authPanel.hidden = false;
			setMode(false);
			showMessage('Cannot connect to the local authentication server. Start it with "node server.js". ' + error.message, 'error');
		});
}());
>>>>>>> 92e6a38 (Updated commit)
