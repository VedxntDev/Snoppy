const vscode=require("vscode");
const {execFile}=require("node:child_process");
exports.activate=context=>{
 const out=vscode.window.createOutputChannel("Snoopy");
 context.subscriptions.push(out);
 for(const action of ["pause","resume"])context.subscriptions.push(vscode.commands.registerCommand("snoopy."+action,async()=>{
 const folders=vscode.workspace.workspaceFolders;
 if(!folders?.length||!vscode.workspace.isTrusted)return vscode.window.showErrorMessage("Open a trusted Git workspace.");
 const folder=folders.length===1?folders[0]:await vscode.window.showWorkspaceFolderPick();
 if(!folder)return;
 const note=action==="pause"?await vscode.window.showInputBox({prompt:"Next step on this branch",ignoreFocusOut:true}):undefined;
 if(action==="pause"&&!note?.trim())return;
 const child=execFile(vscode.workspace.getConfiguration("snoopy").get("executable"),action==="pause"?["pause"]:["resume","--json"],{cwd:folder.uri.fsPath,timeout:15000,maxBuffer:16777216},(err,data,stderr)=>{
 if(err)return vscode.window.showErrorMessage(stderr||"Check the Snoopy executable setting.");
 if(action==="pause")return vscode.window.showInformationMessage(data.trim());
 try{
 const r=JSON.parse(data);
 if(r.version!==1)throw Error();
 out.clear();out.appendLine([r.branch,r.next||r.subject,...r.warnings,"Review first",...r.overlap,"In progress",...r.dirty,r.check?"Historical check: "+r.check.status:""].join("\n"));out.show();
 }catch{vscode.window.showErrorMessage("Update the Snoopy CLI to read this report.")}
 });
 child.stdin.on("error",()=>{});child.stdin.end(note||"");
 }));
};
