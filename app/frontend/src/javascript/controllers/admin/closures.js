'use strict';

/**
 * Controller used by the closure-periods admin page.
 * Thin wrapper that bridges growl notifications into the React component.
 */
Application.Controllers.controller('ClosurePeriodsController', ['$scope', 'growl',
  function ($scope, growl) {
    $scope.onSuccess = function (message) {
      growl.success(message);
    };

    $scope.onError = function (message) {
      console.error(message);
      growl.error(message);
    };
  }
]);
