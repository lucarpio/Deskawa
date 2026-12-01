# Deskawa — Momonga Desktop Pet

**Deskawa** es una aplicación de escritorio ultraligera para Windows inspirada en [`ayangweb/BongoCat`](https://github.com/ayangweb/bongocat), protagonizada por **Momonga** (*Chiikawa*), dibujado vectorialmente en HTML5 Canvas 2D y ejecutado con **Tauri v2 (Rust + WebView2 + TypeScript)**.

Momonga acompaña tu escritorio en tiempo real: su patita izquierda sigue tu cursor sobre el mousepad y anima los clics/scroll, mientras su patita derecha alcanza cada tecla física exacta e ilumina el teclado compacto en color menta/cian, levantando su cola esponjosa celeste al escribir.

---

## Características principales

* **Seguimiento global en tiempo real (Windows)** mediante hooks nativos de bajo nivel (`WH_KEYBOARD_LL` / `WH_MOUSE_LL`) sin interferir con acentos, tildes ni `Ñ` en distribuciones Español/Inglés.
* **Ilustración y animaciones fieles a Chiikawa**:
  * Expresión neutral clásica de Momonga, parpadeo natural, seguimiento de ojos hacia el cursor y cola esponjosa que se levanta al teclear.
  * Expresiones automáticas (*Presumido*, *Emocionado* al escribir rápido y *Soñoliento* tras inactividad) y manuales (*Presumido*, *Feliz*, *Ojitos llorosos* con orejas caídas y lágrimas animadas).
* **Modos de patas**:
  * *Mouse + Teclado (Clásico)*: pata izquierda fija en el mouse y pata derecha en el teclado.
  * *Dos patas en teclado*: ambas patas ayudan al escribir y vuelven al mouse cuando lo mueves.
* **Personalización y props opcionales**:
  * 4 paletas de colores (*Momonga Clásico*, *Sakura Milk*, *Sky Soda*, *Lavanda Nocturna*).
  * Props decorativos opcionales: *Bowl de arroz*, *Cojín / pan amarillo* y *Pétalos de sakura*.
  * Modo espejo horizontal, tamaño escalable (`50%–180%`), opacidad (`20%–100%`), *Always on top* y *Click-through* (penetración de mouse).
* **Extras e idioma**:
  * Sonidos suaves de teclado y clic sintetizados localmente con Web Audio API (desactivados por defecto).
  * Interfaz de Ajustes y menú de bandeja del sistema en **Español** e **Inglés**.
  * Inicio automático opcional con Windows y persistencia automática de posición y configuración.

---

## Atajos globales por defecto

| Atajo | Acción |
| :--- | :--- |
| `Ctrl + Shift + M` | Mostrar / Ocultar Momonga |
| `Ctrl + Shift + P` | Activar / Desactivar penetración de mouse (*click-through*) |
| `Ctrl + Alt + 1` | Expresión: Presumido |
| `Ctrl + Alt + 2` | Expresión: Feliz |
| `Ctrl + Alt + 3` | Expresión: Ojitos llorosos |

> **Tip**: Arrastra a Momonga con **clic izquierdo** y abre la ventana de Ajustes con **clic derecho** sobre Momonga o haciendo clic en su ícono en la bandeja del sistema.

---

## Instalación (Windows)

Descarga el instalador más reciente desde la pestaña **[Releases](https://github.com/lucarpio/Deskawa/releases)**:

* **`Deskawa_*_x64-setup.exe`** *(Recomendado)*: instalador NSIS con selector de idioma (Español / English) que se instala para el usuario actual sin requerir permisos de administrador.
* **`Deskawa_*_x64_en-US.msi`**: paquete instalador MSI estándar de Windows.

---

## Desarrollo local

### Requisitos

* [Node.js](https://nodejs.org/) (v20+)
* [Rust](https://rustup.rs/) (`stable-x86_64-pc-windows-msvc`)
* [Visual Studio 2022 C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (workload *Desktop development with C++*)
* WebView2 Runtime (incluido en Windows 10/11)

### Comandos

```powershell
# Instalar dependencias frontend
npm install

# Ejecutar en modo desarrollo
npm run tauri dev

# Ejecutar checks y tests
npx tsc --noEmit
cargo test --manifest-path src-tauri/Cargo.toml

# Compilar instaladores de producción (.exe NSIS y .msi)
npm run tauri build
```
