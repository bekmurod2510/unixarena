# UnixArena

## Requirements

- [Node.js](https://nodejs.org/) 24.2 or newer
- [Docker](https://www.docker.com/products/docker-desktop/), only needed to build the Linux image

## Run the project

1. Get the code and install the dependencies:

   ```
   git clone https://github.com/bekmurod2510/unixarena.git
   cd unixarena/frontend
   npm install
   ```

2. Start Docker, then build the Linux image. This takes a few minutes:

   ```
   npm run build:vm
   ```

   You only need to do this once, and again whenever `frontend/alpine/` changes.

3. Start the app:

   ```
   npm run dev
   ```

   It opens in your browser at http://localhost:5173, or at the address shown in the terminal if that port is taken. Press `Ctrl+C` in the terminal to stop it.

## Run the production build

From `frontend/`, after steps 1 and 2:

```
npm run build
npm run preview
```

Then open http://localhost:4173.
