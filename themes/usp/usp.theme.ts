// The usp theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in usp.settings.json and the generated usp.settings.ts;
// change them with `astryx experimental theme editor set usp ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {uspSettings} from './usp.settings';

export const uspTheme = defineTheme({
  extends: uspSettings,
  name: 'usp',
});
