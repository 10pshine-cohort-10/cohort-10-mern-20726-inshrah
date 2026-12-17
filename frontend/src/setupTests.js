import { TextEncoder, TextDecoder } from 'util';
import '@testing-library/jest-dom';

globalThis.TextEncoder = TextEncoder;
globalThis.TextDecoder = TextDecoder;

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }

  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }

  HTMLElement.prototype.getBoundingClientRect = function () {
    return new DOMRect(0, 0, 0, 0)
  }

  HTMLElement.prototype.getClientRects = function () {
    return [new DOMRect(0, 0, 0, 0)]
  }

  Range.prototype.getBoundingClientRect = function () {
    return new DOMRect(0, 0, 0, 0)
  }

  Range.prototype.getClientRects = function () {
    return [new DOMRect(0, 0, 0, 0)]
  }

  document.elementFromPoint = function () {
    return document.body
  }
})