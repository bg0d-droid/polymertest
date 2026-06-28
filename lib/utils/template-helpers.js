/**
@license
Copyright (c) 2017 The Polymer Project Authors. All rights reserved.
This code may only be used under the BSD style license found at http://polymer.github.io/LICENSE.txt
The complete set of authors may be found at http://polymer.github.io/AUTHORS.txt
The complete set of contributors may be found at http://polymer.github.io/CONTRIBUTORS.txt
Code distributed by Google as part of the polymer project is also
subject to an additional IP rights grant found at http://polymer.github.io/PATENTS.txt
*/
import { hideElementsGlobally } from './hide-template-controls.js';
import { Debouncer } from './debounce.js';
import { enqueueDebouncer } from './flush.js';
import { microTask, timeOut } from './async.js';
import { wrap } from './wrap.js';

/**
 * Queries for a `<template>` child of the given element. If no template is
 * found, sets up a MutationObserver to wait for one and calls `onFound` once
 * it appears. Throws if a non-template child mutation occurs.
 *
 * @param {!HTMLElement} element The host element to search for a template child
 * @param {string} elementName The element name for error messages (e.g. 'dom-if')
 * @param {function():void} onFound Callback invoked when the template is found
 *   via MutationObserver (not called if template is found synchronously)
 * @param {boolean=} useWrap Whether to use the wrap() utility for ShadyDOM
 *   compatibility (defaults to false)
 * @return {?HTMLTemplateElement} The template if found synchronously, or null
 *   if a MutationObserver was set up
 */
export function findTemplateChild(element, elementName, onFound, useWrap) {
  const el = useWrap ? wrap(element) : element;
  let template = /** @type {?HTMLTemplateElement} */ (el.querySelector('template'));
  if (!template) {
    let observer = new MutationObserver(() => {
      if ((useWrap ? wrap(element) : element).querySelector('template')) {
        observer.disconnect();
        onFound();
      } else {
        throw new Error(`${elementName} requires a <template> child`);
      }
    });
    observer.observe(element, {childList: true});
    return null;
  }
  return template;
}

/**
 * Hides the given element by setting `display: none` if elements are not
 * being hidden globally (via the legacy optimization setting).
 *
 * @param {!HTMLElement} element The element to conditionally hide
 * @return {void}
 */
export function hideElement(element) {
  if (!hideElementsGlobally()) {
    element.style.display = 'none';
  }
}

/**
 * Dispatches a `dom-change` CustomEvent that bubbles and is composed.
 *
 * @param {!HTMLElement} element The element to dispatch the event from
 * @return {void}
 */
export function dispatchDomChange(element) {
  element.dispatchEvent(new CustomEvent('dom-change', {
    bubbles: true,
    composed: true
  }));
}

/**
 * Debounces a render function using Polymer's Debouncer utility.
 * Enqueues the debouncer for flushing.
 *
 * @param {?Debouncer} debouncer The current debouncer instance (may be null)
 * @param {function():void} fn The function to debounce
 * @param {number=} delay Optional delay in ms; uses microTask if 0 or omitted,
 *   timeOut if > 0
 * @return {!Debouncer} The new debouncer instance
 */
export function debounceRender(debouncer, fn, delay = 0) {
  debouncer = Debouncer.debounce(
    debouncer,
    delay > 0 ? timeOut.after(delay) : microTask,
    fn
  );
  enqueueDebouncer(debouncer);
  return debouncer;
}
