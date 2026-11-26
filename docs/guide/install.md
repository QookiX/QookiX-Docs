---
title: 下载与安装
outline: deep
---

# 下载与安装

## 获取安装包

前往官网的<a href="https://www.qookix.cn/download" target="_self">下载页面</a>，页面会自动识别你当前的系统并推荐对应安装包，也可以手动切换其他平台。如果页面加载异常，可以直接去 <a href="https://github.com/QookiX/QookiX-Launcher/releases" target="_blank" rel="noopener">GitHub Releases</a> 下载。

国内网络环境会默认走镜像源；如果镜像源暂时不可用，页面会自动切回 GitHub 源。

### 各平台安装包格式

| 平台 | 常见格式 | 说明 |
| --- | --- | --- |
| Windows | `.exe` / `.msi` | `.exe` 双击就能装；`.msi` 适合批量部署或静默安装 |
| macOS | `.dmg` | 打开镜像后把图标拖进 Applications 即可 |
| Linux | `.AppImage` / `.deb` / `.rpm` | AppImage 免安装；deb 适用于 Debian/Ubuntu，rpm 适用于 Fedora/openSUSE 等 |

> 实际提供的格式以当次发布页为准，不同版本可能会有调整。

## Windows

1. 下载 `.exe` 安装包。
2. 双击运行，按安装向导完成步骤。
3. 如果弹出 SmartScreen 拦截提示，点「更多信息」→「仍要运行」即可。
4. 装好后从桌面快捷方式或开始菜单打开。

::: details 为什么杀毒软件会误报？
启动器使用 Tauri 打包，目前没有购买代码签名证书，部分杀毒软件会因为「未知发布者」直接报风险。项目代码完全开源，不放心的话可以自己从源码编译，或者把安装目录加进杀软白名单。
:::

## macOS

1. 下载并打开 `.dmg` 文件。
2. 将 **QookiX Launcher** 图标拖入 `Applications` 文件夹。
3. 首次启动如果提示「无法验证开发者」，前往 **系统设置 → 隐私与安全性**，点击「仍要打开」。

::: tip Apple Silicon（M 系列芯片）
x64 版本虽然可以通过 Rosetta 2 运行，但还是建议优先下载标注了 arm64 / aarch64 的原生安装包，性能和功耗表现更好。
:::

## Linux

### AppImage（通用）

```bash
chmod +x QookiX.Launcher_*.AppImage
./QookiX.Launcher_*.AppImage
```

### Debian / Ubuntu

```bash
sudo apt install ./QookiX.Launcher_*.deb
```

### Fedora / openSUSE

```bash
sudo rpm -i QookiX.Launcher_*.rpm
```

::: warning 缺失系统依赖
若启动时报缺少 `webkit2gtk`、`libssl` 等库，按发行版安装对应依赖后重试：

```bash
# Debian / Ubuntu
sudo apt install libwebkit2gtk-4.1-0 libssl3

# Fedora
sudo dnf install webkit2gtk4.1 openssl-libs
```
:::

## 升级

启动器检测到新版本后会弹出更新提示，确认即可升级；也可以在设置里手动检查更新。

覆盖安装不会影响已有的实例、模组和存档，这些文件都存放在独立的游戏目录里。

## 卸载

- **Windows**：打开「设置 → 应用 → 已安装的应用」，找到 QookiX Launcher 卸载。
- **macOS**：把 `Applications` 里的 QookiX Launcher 移到废纸篓。
- **Linux**：运行 `sudo apt remove qookix-launcher` 或 `sudo rpm -e qookix-launcher`；AppImage 版本直接删掉文件即可。

如果需要彻底清理所有本地数据，卸载后再手动删掉游戏目录即可（目录位置见[设置与调优](./settings)）。
