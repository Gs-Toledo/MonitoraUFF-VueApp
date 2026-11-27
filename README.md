# MonitoraUFF

Interface web do MonitoraUFF, feita com Vue 3 e Vuetify, para buscar, reproduzir e exportar
gravações de várias instâncias ZoneMinder.

## Arquitetura

A interface fala **somente** com o backend
[MonitoraUFF-WebAPI](https://github.com/Gs-Toledo/MonitoraUFF-WebAPI). Ela não conhece
endereços, usuários, senhas nem tokens das instâncias ZoneMinder:

- o operador se autentica no backend (`/api/auth`), e o token de sessão vai no cabeçalho
  `Authorization` de cada requisição;
- câmeras e gravações vêm do backend, que identifica cada câmera pelo par
  (instância, câmera);
- vídeo ao vivo e gravado são carregados por links assinados e temporários devolvidos pelo
  backend, de modo que o token de sessão nunca aparece em URLs.

Configure a URL do backend em `.env` (veja `.env.example`):

```sh
VITE_API_URL_MONITORA_BACKEND=https://localhost:7171/api
```

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Zoneminder Image Used In the Project

https://github.com/zoneminder-containers/zoneminder-base
port 88:80

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```
