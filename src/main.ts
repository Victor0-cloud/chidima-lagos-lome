import './style.css';
import { startGame } from './game';
import { mountW166PreviewStudio } from './vehicle/w166-preview';

const root = document.querySelector('#app');
if (!root) throw new Error('Missing #app');
if (new URLSearchParams(location.search).get('preview_ml') === '1') {
  mountW166PreviewStudio(root as HTMLElement);
} else {
  startGame(root as HTMLElement);
}
