// @fintoc/fintoc-react-native ships real .d.ts files (dist/main.d.ts), pero
// su package.json declara "exports" sin la condición "types", así que bajo
// moduleResolution "bundler"/"node16" TypeScript no las encuentra (queda
// como `any` implícito). Este shim re-declara la misma forma a mano.
declare module '@fintoc/fintoc-react-native' {
  import React from 'react';

  export type FintocWidgetOptions = Record<string, any>;

  export interface FintocWidgetEventHandlers {
    onSuccess?: () => void;
    onExit?: () => void;
  }

  export type FintocWidgetViewPropsType = FintocWidgetEventHandlers & {
    options: FintocWidgetOptions;
  };

  export const FintocWidgetView: (props: FintocWidgetViewPropsType) => React.JSX.Element;
}
