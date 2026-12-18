# 终端 UTF-8 默认

让 DSH 里每一次终端调用都以 UTF-8 为准，而不是 Windows 的 ANSI 代码页（本机为 CP936/GBK）。

## 解决的问题

在 DSH 的 `pwsh` 工具里运行 Python，把中文输出重定向或通过管道交给 DSH 时，屏幕上会出现 `����`：

- 子进程的 stdout 被 DSH 按 UTF-8 解码；而 CP936 系统上的 Python 在 stdout 不是控制台时会退回 `gbk` 编码，两者对不上，字节就被替换成 `U+FFFD`。写入文件的字节其实是好的，坏的只是终端回显。
- 复制成 GBK 后再交给 UTF-8 解码器，一个三四个汉字的词往往只剩两三个替换符，看起来像“字丢了”。

## 安装

需要可用的 DeepSeek Harness。已发布到 npm。

### DSH Desktop

1. 在侧栏打开 **插件**，点击 **添加插件**（或从下拉菜单选择 **安装第三方插件**）。
2. 输入包名 `dsh-terminal-utf8`，按需选择安装源（npm 官方源或中国大陆镜像源），点击 **安装**。
3. 安装完成后点击 **立即启用**。如果关闭了对话框，可在 **已安装插件** 中打开该组合包的开关；如界面提示需要重启，请重启 DSH。

也可以在本地目录安装。先克隆仓库并安装依赖：

```powershell
git clone https://github.com/wxp203/dsh-terminal-utf8.git
cd dsh-terminal-utf8
pnpm install
```

然后在 **添加插件** 中填入该目录的绝对路径，点击 **安装** → **立即启用**。以目录方式链接安装不会自动安装依赖，所以必须先执行 `pnpm install`。

> `desktop` profile 由 DSH Desktop 独占管理，CLI 会拒绝 `dsh plugin --profile desktop ...`，请在桌面应用的插件页安装。

### CLI 管理的 profile（例如 `web`）

通过 DSH CLI 从 npm 安装：

```powershell
dsh plugin --profile web add dsh-terminal-utf8
```

也可以从 GitHub 源码安装：

```powershell
dsh plugin --profile web add github:wxp203/dsh-terminal-utf8
```

禁用或卸载插件后，它写入进程环境的变量会恢复为加载前的值。

## 收录声明

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

## 用法

安装并在 **设置 → 插件** 中启用本插件即可，无需其他操作。它把自己配置的变量写进 DSH 进程的环境变量，此后每一个 `pwsh` 调用及其子进程都会继承：

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `PYTHONUTF8` | `1` | 打开 Python 的 UTF-8 模式，stdout/文件 I/O 都按 UTF-8 |
| `PYTHONIOENCODING` | `utf-8` | 给忽略 UTF-8 模式的解释器兜底 |
| `PYTHONLEGACYWINDOWSSTDIO` | `0` | 不退回旧的 ANSI stdio 路径 |

变量与替换策略都在插件配置里（`variables`、`override`）：默认**不覆盖** DSH 进程里已有的同名变量，你显式设置的值仍然优先；把 `override` 打开才会强制覆盖。清空 `variables` 就等于停用注入。

## 生效范围与限制

- 影响的是**下一次启动后**新建的终端调用；已经开着的会话、以及本插件加载之前正在运行的子进程不受影响。改动也只在 DSH 进程内有效，不会写系统环境变量。
- 只解决“子进程按什么编码写”的一半问题。若某个程序无视这些变量（例如自带 `chcp 936` 或硬编码 GBK 的老工具），仍需在命令里自行处理。
- Windows 控制台本身仍由 `chcp` 决定；DSH 的 `pwsh` 调用每次都会把 `[Console]::OutputEncoding` 设为 UTF-8，因此 `chcp 936` 的显示只影响你用其他终端手动查看的场景。
- 不改变文件读写：Python 里显式写了 `encoding='gbk'` 的代码仍按 GBK 读文件，本插件只影响进程默认的文本编码。
