# 📱 Gravity Find – Guia de Deploy na Google Play Store

## Pré-requisitos

| Ferramenta | Versão Mínima | Status no seu PC |
|------------|---------------|------------------|
| Node.js | 18+ | ✅ v22.14.0 |
| npm | 8+ | ✅ 10.9.2 |
| Java JDK | 17+ | ⚠️ v1.8 (precisa atualizar!) |
| Android Studio | Latest | ❌ Instalar |
| Conta Google Play Console | — | Necessária ($25 taxa única) |

> [!CAUTION]
> **Java 8 detectado.** O Capacitor 8 + Android Gradle 8 requerem **JDK 17+**.
> Baixe em: https://adoptium.net/temurin/releases/ (Temurin 17 LTS)

---

## Passo 1: Instalar Android Studio

1. Baixe: https://developer.android.com/studio
2. Instale e abra o Android Studio.
3. Vá em **SDK Manager** → SDK Platforms → instale **Android 14 (API 34)**.
4. Em **SDK Tools**, instale:
   - Android SDK Build-Tools
   - Android SDK Command-line Tools
   - Android Emulator (opcional)
5. Configure a variável de ambiente:
   ```
   ANDROID_HOME = C:\Users\<seu_usuario>\AppData\Local\Android\Sdk
   ```
   E adicione ao PATH:
   ```
   %ANDROID_HOME%\platform-tools
   %ANDROID_HOME%\tools
   ```

---

## Passo 2: Instalar JDK 17

1. Baixe o JDK 17 em: https://adoptium.net/temurin/releases/
2. Instale e configure `JAVA_HOME`:
   ```
   JAVA_HOME = C:\Program Files\Eclipse Adoptium\jdk-17.x.x-hotspot
   ```

---

## Passo 3: Abrir o Projeto no Android Studio

No terminal, na pasta do projeto (`Desktop/app`):

```bash
npm run sync
npm run open
```

Isso sincroniza os assets web e abre o Android Studio automaticamente.

---

## Passo 4: Gerar Keystore de Assinatura (OBRIGATÓRIO para Play Store)

A Play Store requer que o APK/AAB seja assinado digitalmente.

```bash
keytool -genkeypair -v -keystore my-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias gravity-find
```

Responda as perguntas (nome, organização, senha).

> [!WARNING]
> **GUARDE ESTE ARQUIVO E SENHAS EM LOCAL SEGURO!**
> Se você perder o keystore, **não poderá mais atualizar o app** na Play Store.

Mova o arquivo `my-release-key.jks` para a pasta `Desktop/app/`.

---

## Passo 5: Configurar Assinatura no Gradle

Crie o arquivo `android/keystore.properties`:

```properties
storeFile=../../my-release-key.jks
storePassword=SUA_SENHA_DO_KEYSTORE
keyAlias=gravity-find
keyPassword=SUA_SENHA_DA_CHAVE
```

> [!IMPORTANT]
> Adicione `keystore.properties` e `*.jks` ao `.gitignore` para nunca commitar senhas!

---

## Passo 6: Gerar AAB (Android App Bundle)

A Play Store agora exige **.aab** (não .apk) para novos apps.

### Pelo Android Studio:
1. Abra o projeto: `npm run open`
2. Menu → **Build** → **Generate Signed Bundle / APK**
3. Selecione **Android App Bundle**
4. Escolha o keystore e preencha as senhas
5. Selecione **release** e clique em **Finish**
6. O arquivo será gerado em:
   ```
   android/app/build/outputs/bundle/release/app-release.aab
   ```

### Pelo Terminal (alternativa):
```bash
cd android
./gradlew bundleRelease
```

---

## Passo 7: Testar Localmente (Opcional)

Para gerar um APK de debug e instalar no celular:

```bash
cd android
./gradlew assembleDebug
```

O APK estará em `android/app/build/outputs/apk/debug/app-debug.apk`.

Instale no celular via cabo USB:
```bash
adb install app/build/outputs/apk/debug/app-debug.apk
```

---

## Passo 8: Publicar na Google Play Console

1. Acesse: https://play.google.com/console
2. Crie uma conta de desenvolvedor ($25 única)
3. Crie um novo app:
   - **Nome**: Gravity Find
   - **Idioma**: Português (Brasil)
   - **Tipo**: Jogo
   - **Categoria**: Puzzle
   - **Gratuito/Pago**: A seu critério

### Informações Obrigatórias:

| Item | O que preencher |
|------|----------------|
| **Ícone do app** | 512x512 PNG (sem transparência) |
| **Feature graphic** | 1024x500 PNG (banner promocional) |
| **Screenshots** | Mínimo 2 capturas de tela do jogo |
| **Descrição curta** | Até 80 caracteres |
| **Descrição completa** | Até 4000 caracteres |
| **Política de privacidade** | URL obrigatória |
| **Classificação etária** | Preencher questionário IARC |
| **Target audience** | Selecionar faixas etárias |

### Upload do AAB:
1. Vá em **Release** → **Production** → **Create new release**
2. Faça upload do arquivo `.aab`
3. Adicione notas da versão
4. **Review** → **Start rollout to production**

> [!NOTE]
> A revisão do Google leva de **algumas horas a 7 dias** na primeira publicação.

---

## Passo 9: Ícones do App

Substitua os ícones padrão do Capacitor pelos seus em:

```
android/app/src/main/res/
├── mipmap-hdpi/       (72x72)
├── mipmap-mdpi/       (48x48)
├── mipmap-xhdpi/      (96x96)
├── mipmap-xxhdpi/     (144x144)
├── mipmap-xxxhdpi/    (192x192)
```

Cada pasta deve ter `ic_launcher.png` e `ic_launcher_round.png`.

**Ferramenta recomendada:** Use o [Image Asset Studio](https://developer.android.com/studio/write/image-asset-studio) do Android Studio:
- Clique com botão direito em `res` → **New** → **Image Asset**

---

## Resumo dos Comandos

```bash
# Sincronizar código web → Android
npm run sync

# Abrir no Android Studio
npm run open

# Gerar AAB para Play Store (no terminal)
cd android && ./gradlew bundleRelease

# Gerar APK para teste
cd android && ./gradlew assembleDebug
```

---

## Estrutura Final do Projeto

```
Desktop/app/
├── package.json
├── capacitor.config.json
├── my-release-key.jks          ← seu keystore (NÃO commitar)
├── www/                        ← código do jogo
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   ├── js/matter.min.js
│   └── assets/*.svg
└── android/                    ← projeto Android (gerado pelo Capacitor)
    ├── keystore.properties     ← senhas do keystore (NÃO commitar)
    └── app/
        ├── build.gradle        ← configurado com signing
        └── src/main/
            ├── AndroidManifest.xml  ← configurado para jogo
            └── res/                 ← ícones e splash screens
```
