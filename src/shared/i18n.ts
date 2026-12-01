import type { Language, PaletteId } from './types';

export interface I18nStrings {
  appTitle: string;
  subtitle: string;
  tabs: {
    general: string;
    appearance: string;
    interaction: string;
    shortcuts: string;
  };
  general: {
    title: string;
    language: string;
    autostart: string;
    autostartDesc: string;
    resetPos: string;
    resetPosDone: string;
  };
  window: {
    title: string;
    scale: string;
    opacity: string;
    alwaysOnTop: string;
    alwaysOnTopDesc: string;
    mirror: string;
    mirrorDesc: string;
    clickThrough: string;
    clickThroughDesc: string;
  };
  interaction: {
    title: string;
    pawMode: string;
    pawClassic: string;
    pawClassicDesc: string;
    pawTwo: string;
    pawTwoDesc: string;
    emotesTitle: string;
    emotesDesc: string;
    emoteAuto: string;
    emoteSmug: string;
    emoteHappy: string;
    emoteCrybaby: string;
  };
  appearance: {
    title: string;
    palette: string;
    palettes: Record<PaletteId, string>;
    propsTitle: string;
    riceBowl: string;
    riceBowlDesc: string;
    yellowCushion: string;
    yellowCushionDesc: string;
    sakuraPetals: string;
    sakuraPetalsDesc: string;
  };
  audio: {
    title: string;
    enabled: string;
    enabledDesc: string;
    volume: string;
    testSound: string;
  };
  shortcuts: {
    title: string;
    desc: string;
    toggleVisible: string;
    toggleClickThrough: string;
    emoteSmug: string;
    emoteHappy: string;
    emoteCrybaby: string;
    pressKeys: string;
    clear: string;
    warningsTitle: string;
  };
  footerHint: string;
}

export const STRINGS: Record<Language, I18nStrings> = {
  es: {
    appTitle: 'Deskawa — Ajustes',
    subtitle: 'Compañero de escritorio Momonga',
    tabs: {
      general: 'General',
      appearance: 'Apariencia',
      interaction: 'Interacción',
      shortcuts: 'Atajos',
    },
    general: {
      title: 'General e Idioma',
      language: 'Idioma de la interfaz',
      autostart: 'Iniciar con Windows',
      autostartDesc: 'Abre Deskawa automáticamente al encender tu PC',
      resetPos: 'Restablecer posición en pantalla',
      resetPosDone: 'Posición restablecida',
    },
    window: {
      title: 'Ventana',
      scale: 'Tamaño de Momonga',
      opacity: 'Opacidad',
      alwaysOnTop: 'Siempre visible (Always on top)',
      alwaysOnTopDesc: 'Mantiene a Momonga flotando sobre otras ventanas',
      mirror: 'Modo espejo horizontal',
      mirrorDesc: 'Voltea el escritorio y las patas horizontalmente',
      clickThrough: 'Penetración de mouse (Click-through)',
      clickThroughDesc:
        'Los clics atraviesan a Momonga. Usa el atajo global o la bandeja para desactivarlo.',
    },
    interaction: {
      title: 'Patas y Expresiones',
      pawMode: 'Modo de patas',
      pawClassic: 'Mouse + Teclado (Clásico)',
      pawClassicDesc: 'Pata izquierda en el mouse, pata derecha en el teclado (fiel a las capturas)',
      pawTwo: 'Dos patas en teclado',
      pawTwoDesc: 'Usa ambas patas al escribir y vuelve al mouse cuando lo mueves',
      emotesTitle: 'Probar expresiones de Momonga',
      emotesDesc:
        'Normalmente cambia solo según tu ritmo o inactividad, pero puedes forzar una expresión:',
      emoteAuto: 'Automático',
      emoteSmug: 'Presumido',
      emoteHappy: 'Feliz',
      emoteCrybaby: 'Ojitos llorosos',
    },
    appearance: {
      title: 'Paleta y Props Decorativos',
      palette: 'Paleta de colores',
      palettes: {
        'momonga-classic': 'Momonga Clásico',
        'sakura-milk': 'Sakura Milk',
        'sky-soda': 'Sky Soda',
        'midnight-lavender': 'Lavanda Nocturna',
      },
      propsTitle: 'Props opcionales alrededor del escritorio',
      riceBowl: 'Bowl de arroz',
      riceBowlDesc: 'Tazón de arroz blanco detrás del lado derecho del escritorio',
      yellowCushion: 'Cojín / pan amarillo',
      yellowCushionDesc: 'Cojín dorado detrás del lado izquierdo',
      sakuraPetals: 'Pétalos de sakura',
      sakuraPetalsDesc: 'Flores y pétalos suaves cayendo detrás de Momonga',
    },
    audio: {
      title: 'Efectos de Sonido',
      enabled: 'Sonido suave de teclas y clics',
      enabledDesc: 'Sintetizado localmente sin archivos externos (desactivado por defecto)',
      volume: 'Volumen',
      testSound: 'Probar sonido',
    },
    shortcuts: {
      title: 'Atajos Globales',
      desc: 'Haz clic en un campo y presiona la combinación de teclas deseada (Esc para cancelar).',
      toggleVisible: 'Mostrar / Ocultar Momonga',
      toggleClickThrough: 'Alternar penetración de mouse',
      emoteSmug: 'Expresión: Presumido',
      emoteHappy: 'Expresión: Feliz',
      emoteCrybaby: 'Expresión: Ojitos llorosos',
      pressKeys: 'Presiona teclas...',
      clear: 'Limpiar',
      warningsTitle: 'Aviso al registrar atajos:',
    },
    footerHint: 'Tip: Arrastra a Momonga con clic izquierdo y abre ajustes con clic derecho.',
  },
  en: {
    appTitle: 'Deskawa — Settings',
    subtitle: 'Momonga Desktop Companion',
    tabs: {
      general: 'General',
      appearance: 'Appearance',
      interaction: 'Interaction',
      shortcuts: 'Shortcuts',
    },
    general: {
      title: 'General & Language',
      language: 'Interface language',
      autostart: 'Launch with Windows',
      autostartDesc: 'Automatically start Deskawa when Windows boots',
      resetPos: 'Reset screen position',
      resetPosDone: 'Position reset',
    },
    window: {
      title: 'Window',
      scale: 'Momonga scale',
      opacity: 'Opacity',
      alwaysOnTop: 'Always on top',
      alwaysOnTopDesc: 'Keep Momonga floating above other windows',
      mirror: 'Mirror horizontally',
      mirrorDesc: 'Flip the desk, keyboard and paws horizontally',
      clickThrough: 'Click-through (mouse passthrough)',
      clickThroughDesc:
        'Mouse clicks pass through Momonga. Use the global shortcut or system tray to toggle off.',
    },
    interaction: {
      title: 'Paws & Expressions',
      pawMode: 'Paw mode',
      pawClassic: 'Mouse + Keyboard (Classic)',
      pawClassicDesc: 'Left paw stays on the mouse, right paw reaches every key',
      pawTwo: 'Two paws on keyboard',
      pawTwoDesc: 'Both paws type across the keyboard and return to the mouse when moved',
      emotesTitle: 'Trigger Momonga expressions',
      emotesDesc:
        'Changes automatically with typing bursts or idle time, or trigger one manually:',
      emoteAuto: 'Auto',
      emoteSmug: 'Smug',
      emoteHappy: 'Happy',
      emoteCrybaby: 'Teary-eyed',
    },
    appearance: {
      title: 'Palette & Decorative Props',
      palette: 'Color palette',
      palettes: {
        'momonga-classic': 'Momonga Classic',
        'sakura-milk': 'Sakura Milk',
        'sky-soda': 'Sky Soda',
        'midnight-lavender': 'Midnight Lavender',
      },
      propsTitle: 'Optional desk props',
      riceBowl: 'Rice bowl',
      riceBowlDesc: 'Steamed rice bowl behind the right side of the desk',
      yellowCushion: 'Yellow cushion / bread',
      yellowCushionDesc: 'Golden cushion tucked behind the left side',
      sakuraPetals: 'Sakura petals',
      sakuraPetalsDesc: 'Blossoms and gently drifting petals behind Momonga',
    },
    audio: {
      title: 'Sound Effects',
      enabled: 'Soft key & click sounds',
      enabledDesc: 'Synthesized locally with Web Audio (off by default)',
      volume: 'Volume',
      testSound: 'Test sound',
    },
    shortcuts: {
      title: 'Global Shortcuts',
      desc: 'Click a field and press your desired key combination (Esc to cancel).',
      toggleVisible: 'Show / Hide Momonga',
      toggleClickThrough: 'Toggle click-through',
      emoteSmug: 'Expression: Smug',
      emoteHappy: 'Expression: Happy',
      emoteCrybaby: 'Expression: Teary-eyed',
      pressKeys: 'Press keys...',
      clear: 'Clear',
      warningsTitle: 'Shortcut registration warnings:',
    },
    footerHint: 'Tip: Drag Momonga with left-click and open settings with right-click.',
  },
};
