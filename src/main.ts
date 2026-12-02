import './style.css';
import { startGame } from './game';

const root = document.querySelector('#app');
if (!root) throw new Error('Missing #app');
startGame(root as HTMLElement);
