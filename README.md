# Gravity Find 🎮

Gravity Find é um jogo de objetos escondidos com física e giroscópio, desenvolvido com tecnologias web e Capacitor para Android.

## 🚀 Começando

Essas instruções permitirão que você obtenha uma cópia do projeto em operação na sua máquina local para fins de desenvolvimento e teste.

### 📋 Pré-requisitos

Você precisa ter instalado em sua máquina:
*   [Node.js](https://nodejs.org/) (versão LTS recomendada)
*   [Android Studio](https://developer.android.com/studio) (para compilar e rodar no emulador/dispositivo Android) - certifique-se de instalar o SDK do Android e configure as variáveis de ambiente necessárias.

### 🔧 Instalação

1.  Clone o repositório (caso ainda não tenha feito):
    ```bash
    git clone https://github.com/seu-usuario/gravity-find.git
    cd gravity-find
    ```

2.  Instale as dependências do projeto:
    ```bash
    npm install
    ```

## 📱 Executando o Projeto

### Web (Desenvolvimento)
Como este é um projeto baseado em tecnologias web padrão (HTML/CSS/JS), você pode testar a lógica do jogo de duas formas:
1.  Abrir o arquivo `www/index.html` diretamente no seu navegador.
2.  Usar uma extensão como **Live Server** (VS Code) para servir a pasta `www`.

### Android
Para rodar no Android (Emulador ou Dispositivo físico):

1.  Sincronize as alterações da pasta `www` com o projeto nativo Android:
    ```bash
    npm run sync
    ```

2.  Abra o projeto no Android Studio:
    ```bash
    npm run open
    ```

3.  No Android Studio:
    *   Aguarde a sincronização do Gradle.
    *   Selecione seu dispositivo ou emulador na barra superior.
    *   Clique no botão **Run** (ícone de play verde ▶️) para compilar e instalar o aplicativo.

## 📦 Comandos Disponíveis

No arquivo `package.json`, os seguintes scripts estão configurados:

*   `npm run sync`: Copia os assets da pasta `www` para a plataforma Android e atualiza os plugins (alias para `npx cap sync android`).
*   `npm run open`: Abre o projeto nativo no Android Studio (alias para `npx cap open android`).
*   `npm run build`: Mesmo que o sync aqui, útil para pipelines de build.

## 🛠️ Tecnologias Utilizadas

*   **HTML5 / CSS3 / JavaScript**: Core do jogo.
*   **Capacitor**: Ponte entre a aplicação web e o hardware nativo do Android.
*   **Android SDK**: Ferramentas de desenvolvimento Android.

## 📄 Licença

Este projeto está sob a licença ISC.
