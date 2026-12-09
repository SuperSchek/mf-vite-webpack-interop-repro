import { probe } from 'vite_remote/Probe';
import { compile, version } from 'vue';
import 'toy-elements/widget';

export const registration = { probe, compile, version };
