// Runs before every test file
import { TextDecoder, TextEncoder } from 'util';
import '@testing-library/jest-dom';
import './i18n';

// What real browsers have and the test browser does not
Object.assign(global, { TextDecoder, TextEncoder });
window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLMediaElement.prototype.pause = () => {};
window.matchMedia = window.matchMedia || (() => ({ matches: false }));
