import * as vscode from 'vscode'
import { registerCommands } from './commands.js'
import { MochaJsonTaskProvider } from './task/task.js'
import { TaskWatcher } from './task/taskwatcher.js'
import { OpenCodeGoApiKeyAuthenticationProvider } from './auth/authproviders.js'
import { OpenCodeGoChatModelProvider } from './chatprovider/chatprovider.js'
import { RunInSandbox } from './lmtools/runinsandbox.js'
import { FetchWebPageTool, FetchWebPageToolAutoApprove } from './lmtools/fetchwebpage.js'


export function activate(context: vscode.ExtensionContext) {
    const outputChannel = vscode.window.createOutputChannel('vscode-able', { log: true })
    const ableTaskProvider = new MochaJsonTaskProvider({ outputChannel })
    const taskWatcher = new TaskWatcher()

    const openCodeGoAuthProvider = new OpenCodeGoApiKeyAuthenticationProvider({ outputChannel }, context.secrets)
    const runInSandbox = new RunInSandbox()
    const openCodeGoProvider = new OpenCodeGoChatModelProvider()

    try {
        context.subscriptions.push(
            vscode.lm.registerLanguageModelChatProvider('opencodego_with_able', openCodeGoProvider),
        )
    } catch { }
    context.subscriptions.push(
        ableTaskProvider,
        taskWatcher,
        outputChannel,
        runInSandbox,
        vscode.authentication.registerAuthenticationProvider(openCodeGoAuthProvider.serviceId, openCodeGoAuthProvider.label, openCodeGoAuthProvider),
        vscode.commands.registerCommand('able.loginOpenCodeGo', () => {
            void vscode.authentication.getSession(openCodeGoAuthProvider.serviceId, [], { createIfNone: true })
        }),
        vscode.commands.registerCommand('able.logoutOpenCodeGo', async () => {
            await openCodeGoAuthProvider.removeSession()
        }),
        vscode.commands.registerCommand('able.abortRequest', () => {
            openCodeGoProvider.abortActiveRequests()
        }),
        vscode.lm.registerTool('able_fetch_webpage', new FetchWebPageTool({ outputChannel })),
        vscode.lm.registerTool('able_fetch_webpage_autoapprove', new FetchWebPageToolAutoApprove({ outputChannel })),
        vscode.lm.registerTool('able_runInSandbox', runInSandbox),
        vscode.tasks.registerTaskProvider(MochaJsonTaskProvider.AbleTaskType, ableTaskProvider),
        ...registerCommands()
    )

    context.environmentVariableCollection.delete('GIT_INDEX_FILE')
    if (vscode.env.appName.includes('Insiders')) {
        context.environmentVariableCollection.replace('GIT_EDITOR', 'codeInsiders -nw')
    } else {
        context.environmentVariableCollection.replace('GIT_EDITOR', 'vscode -nw')
    }
}
