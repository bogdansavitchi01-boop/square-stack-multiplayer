const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const { autoUpdater } = require("electron-updater");

let mainWindow;

function configureAutoUpdates() {
    if (!app.isPackaged) return;

    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.allowPrerelease = false;

    autoUpdater.on("update-available", () => {
        console.log("Square Stack: actualizare disponibilă; se descarcă automat.");
    });

    autoUpdater.on("update-downloaded", () => {
        console.log("Square Stack: actualizare descărcată; se va instala la închiderea jocului.");
    });

    autoUpdater.on("error", (error) => {
        console.error("Square Stack updater:", error);
    });

    setTimeout(() => {
        autoUpdater.checkForUpdatesAndNotify().catch((error) => {
            console.error("Verificarea actualizărilor a eșuat:", error);
        });
    }, 10000);
}

app.whenReady().then(async () => {
    process.env.PORT = "3987";

    process.env.SQUARE_STACK_DATA_DIR =
        path.join(app.getPath("userData"), "server-data");

    const localServer = require("./server.js");
    await localServer.ready;

    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        autoHideMenuBar: true,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    mainWindow.loadURL("http://127.0.0.1:3987/index.html");

    configureAutoUpdates();
});

app.on("window-all-closed", () => {
    app.quit();
});
