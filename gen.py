#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os

html = r'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>API Key Manager</title>
<style>
:root{--sidebar:#1e1e2e;--sidebar-hover:#2a2a3e;--sidebar-active:#363654;--accent:#6c5ce7;--accent-light:#a29bfe;--bg:#f5f5f7;--card:#fff;--border:#e0e0e0;--text:#1d1d1f;--text2:#6e6e73;--text3:#aeaeb2;--success:#34c759;--danger:#ff3b30;--warning:#ff9500}
*{margin:0;padding:0;box-sizing:border-box}
html,body{height:100%;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Microsoft YaHei','PingFang SC',sans-serif;font-size:13px;color:var(--text);background:var(--bg)}
.app{display:flex;height:100vh}
.sidebar{width:220px;background:var(--sidebar);color:#fff;display:flex;flex-direction:column;flex-shrink:0;user-select:none}
.sidebar-header{padding:16px 16px 12px;border-bottom:1px solid rgba(255,255,255,0.06)}
.sidebar-header h1{font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px}
.sidebar-header h1 span{font-size:18px}
.sidebar-header p{font-size:11px;color:rgba(255,255,255,0.4);margin-top:3px}
.sidebar-search{padding:8px 12px;margin:8px 10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#fff;font-size:12px;outline:none}
.sidebar-search::placeholder{color:rgba(255,255,255,0.3)}
.platform-list{flex:1;overflow-y:auto;padding:4px 0}
.platform-list::-webkit-scrollbar{width:4px}
.platform-list::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.15);border-radius:2px}
.plat-item{padding:8px 16px;cursor:pointer;display:flex;align-items:center;gap:8px;font-size:12.5px;color:rgba(255,255,255,0.7);transition:all 0.15s;border-left:3px solid transparent}
.plat-item:hover{background:var(--sidebar-hover);color:#fff}
.plat-item.active{background:var(--sidebar-active);color:#fff;border-left-color:var(--accent-light)}
.plat-item .badge{margin-left:auto;background:rgba(255,255,255,0.1);padding:1px 7px;border-radius:10px;font-size:10px;color:rgba(255,255,255,0.5)}
.plat-item .remove-plat{opacity:0;width:18px;height:18px;display:flex;align-items:center;justify-content:center;border-radius:4px;font-size:12px;color:rgba(255,255,255,0.3)}
.plat-item:hover .remove-plat{opacity:1}
.plat-item .remove-plat:hover{background:rgba(255,59,48,0.3);color:var(--danger)}
.sidebar-footer{padding:10px 12px;border-top:1px solid rgba(255,255,255,0.06)}
.sidebar-btn{width:100%;padding:7px;background:rgba(255,255,255,0.08);border:1px dashed rgba(255,255,255,0.15);border-radius:6px;color:rgba(255,255,255,0.5);cursor:pointer;font-size:12px;transition:all 0.15s}
.sidebar-btn:hover{background:rgba(255,255,255,0.12);color:rgba(255,255,255,0.8)}
.main{flex:1;display:flex;flex-direction:column;overflow:hidden}
.topbar{background:var(--card);border-bottom:1px solid var(--border);padding:12px 24px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0}
.topbar-left{display:flex;align-items:center;gap:16px}
.topbar-left h2{font-size:16px;font-weight:600}
.topbar-left .count{font-size:12px;color:var(--text2);background:var(--bg);padding:2px 10px;border-radius:12px}
.topbar-right{display:flex;gap:8px;align-items:center}
.btn{padding:7px 14px;border:none;border-radius:6px;cursor:pointer;font-size:12.5px;font-weight:500;transition:all 0.15s;display:flex;align-items:center;gap:5px}
.btn-primary{background:var(--accent);color:#fff}
.btn-primary:hover{opacity:0.9}
.btn-outline{background:transparent;border:1px solid var(--border);color:var(--text2)}
.btn-outline:hover{border-color:var(--accent);color:var(--accent)}
.stats-bar{background:var(--card);border-bottom:1px solid var(--border);padding:0 24px;display:flex;gap:32px;flex-shrink:0}
.stat-item{padding:10px 0;display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text2);border-bottom:2px solid transparent}
.stat-item .num{font-weight:600;color:var(--text);font-size:14px}
.content{flex:1;overflow-y:auto;padding:16px 24px;background:var(--bg)}
.content::-webkit-scrollbar{width:6px}
.content::-webkit-scrollbar-track{background:transparent}
.content::-webkit-scrollbar-thumb{background:var(--text3);border-radius:3px}
.section{margin-bottom:24px}
.section:last-child{margin-bottom:0}
.section-header{display:flex;align-items:center;gap:8px;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid var(--border)}
.section-header .ico{width:24px;height:24px;border-radius:5px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#fff}
.section-header .name{font-size:13px;font-weight:600;color:var(--text)}
.section-header .cnt{font-size:11px;color:var(--text3);background:var(--bg);padding:1px 8px;border-radius:10px}
.key-table{width:100%;border-collapse:separate;border-spacing:0}
.key-table tr{transition:background 0.1s}
.key-table tr:hover{background:var(--card)}
.key-table td{padding:9px 12px;border-bottom:1px solid var(--border);font-size:12.5px;vertical-align:middle}
.key-table td:first-child{padding-left:0;border-radius:6px 0 0 6px}
.key-table td:last-child{border-radius:0 6px 6px 0}
.key-table .name-cell{font-weight:500;color:var(--text);white-space:nowrap}
.key-table .key-cell{font-family:'SF Mono',Monaco,Consolas,monospace;font-size:11.5px;color:var(--text2);max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.key-table .desc-cell{color:var(--text2);max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.key-table .date-cell{color:var(--text3);font-size:11px;white-space:nowrap}
.status-badge{display:inline-block;padding:1px 8px;border-radius:10px;font-size:10.5px;font-weight:600}
.status-badge.active{background:#e8f8ef;color:#1a7d36}
.status-badge.inactive{background:#fde8e8;color:#b91c1c}
.action-cell{display:flex;gap:4px}
.action-btn{width:26px;height:26px;border:none;border-radius:5px;cursor:pointer;font-size:13px;transition:all 0.12s;display:flex;align-items:center;justify-content:center}
.action-btn:hover{transform:scale(1.1)}
.action-btn.copy{background:#eef0ff;color:var(--accent)}
.action-btn.edit{background:#fff6e5;color:var(--warning)}
.action-btn.del{background:#fde8e8;color:var(--danger)}
.empty-state{text-align:center;padding:60px 20px;color:var(--text3)}
.empty-state .ico{font-size:40px;margin-bottom:12px;opacity:0.4}
.empty-state p{font-size:13px}
.modal{display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.4);z-index:1000;backdrop-filter:blur(6px)}
.modal.active{display:flex;align-items:center;justify-content:center}
.modal-box{background:var(--card);border-radius:12px;width:480px;max-height:85vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,0.2);animation:modalIn 0.2s ease}
@keyframes modalIn{from{transform:translateY(-20px);opacity:0}to{transform:translateY(0);opacity:1}}
.modal-head{padding:18px 24px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center}
.modal-head h3{font-size:16px;font-weight:600}
.modal-close{background:none;border:none;font-size:22px;cursor:pointer;color:var(--text3);width:28px;height:28px;display:flex;align-items:center;justify-content:center;border-radius:5px}
.modal-close:hover{background:var(--bg);color:var(--text)}
.modal-body{padding:20px 24px}
.form-group{margin-bottom:14px}
.form-group label{display:block;margin-bottom:5px;font-size:12px;font-weight:600;color:var(--text)}
.form-group .req{color:var(--danger)}
.form-input,.form-select,.form-textarea{width:100%;padding:8px 12px;border:1.5px solid var(--border);border-radius:6px;font-size:13px;outline:none;transition:border 0.15s;font-family:inherit;background:var(--card)}
.form-input:focus,.form-select:focus,.form-textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(108,92,231,0.1)}
.form-textarea{resize:vertical;min-height:60px}
.form-row{display:flex;gap:8px}
.form-row .form-select{flex:1}
.modal-foot{padding:14px 24px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:8px;background:var(--bg);border-radius:0 0 12px 12px}
.toast{position:fixed;bottom:24px;right:24px;padding:10px 18px;border-radius:8px;color:#fff;font-size:13px;font-weight:500;z-index:2000;animation:toastIn 0.3s ease;box-shadow:0 6px 20px rgba(0,0,0,0.15)}
.toast.success{background:var(--success)}
.toast.error{background:var(--danger)}
@keyframes toastIn{from{transform:translateX(80px);opacity:0}to{transform:translateX(0);opacity:1}}
</style>
</head>
<body>
<div class="app">
<div class="sidebar">
<div class="sidebar-header"><h1><span>&#128273;</span>API Keys</h1><p>Key Management</p></div>
<input class="sidebar-search" id="sideSearch" placeholder="搜索平台..." spellcheck="false">
<div class="platform-list" id="platformList"></div>
<div class="sidebar-footer"><button class="sidebar-btn" onclick="app.showPlat()">+ 新建平台</button></div>
</div>

<div class="main">
<div class="topbar">
<div class="topbar-left"><h2 id="viewTitle">全部Key</h2><span class="count" id="keyCount">0</span></div>
<div class="topbar-right">
<select class="form-select" id="statusFilter" style="width:auto;padding:6px 10px;font-size:12px;border:1px solid #e0e0e0"><option value="all">全部状态</option><option value="active">有效</option><option value="inactive">无效</option></select>
<select class="form-select" id="sortBy" style="width:auto;padding:6px 10px;font-size:12px;border:1px solid #e0e0e0"><option value="created-desc">新到旧</option><option value="created-asc">旧到新</option><option value="name-asc">A-Z</option><option value="name-desc">Z-A</option></select>
<div style="width:1px;height:24px;background:#e0e0e0;margin:0 4px"></div>
<button class="btn btn-outline" onclick="app.exportJson()">&#128229; 导出</button>
<button class="btn btn-primary" onclick="app.showAdd()">+ 新增Key</button>
</div></div>

<div class="stats-bar">
<div class="stat-item"><span class="num" id="totalKeys">0</span> 总Key</div>
<div class="stat-item"><span class="num" id="activeKeys">0</span> 有效</div>
<div class="stat-item"><span class="num" id="platformCount">0</span> 平台</div>
<div class="stat-item"><span class="num" id="recentKey">-</span> 最近</div>
</div>

<div class="content">
<div id="keyContent">
<div class="empty-state"><div class="ico">&#128273;</div><p>暂无API Key，点击右上角"新增Key"按钮添加</p></div>
</div></div></div></div>

<div class="modal" id="addModal"><div class="modal-box">
<div class="modal-head"><h3 id="modalTitle">新增API Key</h3><button class="modal-close" onclick="app.hideAdd()">&times;</button></div>
<form id="addForm">
<input type="hidden" id="editId">
<div class="modal-body">
<div class="form-group"><label>平台 <span class="req">*</span></label>
<div class="form-row"><select class="form-select" id="platform" required></select><button type="button" class="btn btn-outline" onclick="app.showPlat()" style="white-space:nowrap">+新建</button></div></div>
<div class="form-group"><label>服务名称 <span class="req">*</span></label><input type="text" class="form-input" id="serviceName" placeholder="例如: codex、gpt-4" required></div>
<div class="form-group"><label>API Key <span class="req">*</span></label><input type="password" class="form-input" id="apiKey" placeholder="sk-..." required></div>
<div class="form-group"><label>描述</label><textarea class="form-textarea" id="description" placeholder="可选描述信息"></textarea></div>
<div class="form-group"><label>状态</label><select class="form-select" id="status"><option value="active">有效</option><option value="inactive">无效</option></select></div>
</div>
<div class="modal-foot"><button type="button" class="btn btn-outline" onclick="app.hideAdd()">取消</button><button type="submit" class="btn btn-primary" id="submitBtn">添加</button></div>
</form></div></div>

<div class="modal" id="platformModal"><div class="modal-box" style="max-width:380px">
<div class="modal-head"><h3>新建平台</h3><button class="modal-close" onclick="app.hidePlat()">&times;</button></div>
<form id="platformForm">
<div class="modal-body"><div class="form-group"><label>平台名称 <span class="req">*</span></label><input type="text" class="form-input" id="newPlatformName" placeholder="例如: DeepSeek" required></div></div>
<div class="modal-foot"><button type="button" class="btn btn-outline" onclick="app.hidePlat()">取消</button><button type="submit" class="btn btn-primary">创建</button></div>
</form></div></div>

<div id="toast" class="toast" style="display:none"></div>

<script>
const{ipcRenderer}=require("electron");
class App{
constructor(){this.keys=[];this.plats=[];this.cur="all";this.fs="all";this.sr="created-desc";this.ed=false;this._t=null;this.init()}
async init(){await this.load();this.bind();this.sidebar();this.render();this.stats()}
async load(){try{const r=await ipcRenderer.invoke("get-all-data");if(r&&r.success){this.plats=r.data.platforms||this.dp();this.keys=r.data.apiKeys||[]}}catch(e){console.warn(e);this.plats=this.dp();this.keys=[]}}
async save(){try{await ipcRenderer.invoke("save-all-data",{platforms:this.plats,apiKeys:this.keys})}catch(e){}}
dp(){return["智谱AI","DeepSeek","OpenAI","Anthropic","Google","自定义"]}
bind(){const s=this;
document.getElementById("sideSearch").addEventListener("input",function(e){s.sidebar(e.target.value.toLowerCase())});
document.getElementById("statusFilter").addEventListener("change",function(e){s.fs=e.target.value;s.render()});
document.getElementById("sortBy").addEventListener("change",function(e){s.sr=e.target.value;s.render()});
document.getElementById("addForm").addEventListener("submit",function(e){e.preventDefault();s.ed?s.upd():s.add()});
document.getElementById("platformForm").addEventListener("submit",function(e){e.preventDefault();s.np()});
document.getElementById("addModal").addEventListener("click",function(e){if(e.target===this)s.hideAdd()});
document.getElementById("platformModal").addEventListener("click",function(e){if(e.target===this)s.hidePlat()})}
async np(){const n=document.getElementById("newPlatformName").value.trim();if(!n){this.msg("请输入平台名称","error");return}
if(this.plats.indexOf(n)>=0){this.msg("平台已存在","error");return}
this.plats.push(n);await this.save();this.sidebar();this.hidePlat();this.msg("创建成功","success")}
async dp2(n){const c=this.keys.filter(k=>k.platform===n).length;if(c>0){this.msg("平台下还有Key","error");return}
if(!confirm('删除"'+n+'"?'))return;this.plats=this.plats.filter(p=>p!==n);await this.save()
if(this.cur===n)this.cur="all";this.sidebar();this.render();this.msg("已删除","success")}
showPlat(){document.getElementById("newPlatformName").value="";document.getElementById("platformModal").classList.add("active")}
hidePlat(){document.getElementById("platformModal").classList.remove("active")}
sidebar(q){q=q||"";const el=document.getElementById("platformList");const s=this;
let h='<div class="plat-item'+(this.cur==="all"?" active":"")+'" data-p="all">&#128204; 全部<span class="badge">'+this.keys.length+'</span></div>';
this.plats.forEach(p=>{if(q&&p.toLowerCase().indexOf(q)<0)return;const c=this.keys.filter(k=>k.platform===p).length;
h+='<div class="plat-item'+(this.cur===p?" active":"")+'" data-p="'+p.replace(/"/g,"&quot;")+'">'+this.emo(p)+' '+p
+'<span class="badge">'+c+'</span><span class="remove-plat" data-p="'+p.replace(/"/g,"&quot;")+'">&times;</span></div>'});
el.innerHTML=h;
el.querySelectorAll(".plat-item").forEach(t=>{t.addEventListener("click",function(){const p=this.dataset.p;if(p){s.cur=p;s.sidebar();s.render();s.upTitle()}})});
el.querySelectorAll(".remove-plat").forEach(b=>{b.addEventListener("click",function(e){e.stopPropagation();s.dp2(this.dataset.p)})});
this.upTitle();this.ref()}
upTitle(){document.getElementById("viewTitle").textContent=this.cur==="all"?"全部Key":this.cur}
ref(){const el=document.getElementById("platform");if(!el)return;let h='<option value="">选择平台</option>';this.plats.forEach(p=>{h+='<option value="'+p.replace(/"/g,"&quot;")+'">'+p+'</option>'});el.innerHTML=h}
emo(p){const m={"智谱AI":"&#129504;","DeepSeek":"&#128640;","OpenAI":"&#129302;","Anthropic":"&#128172;","Google":"&#128269;","自定义":"&#9881;"};return m[p]||"&#128273;"}
col(p){const m={"智谱AI":"#8b5cf6","DeepSeek":"#f59e0b","OpenAI":"#3b82f6","Anthropic":"#10b981","Google":"#06b6d4","自定义":"#6b7280"};return m[p]||this.hc(p)}
hc(s){let h=0;for(let i=0;i<s.length;i++)h=s.charCodeAt(i)+((h<<5)-h);return"hsl("+Math.abs(h)%360+",65%,55%)"}
fk(){let f=this.keys.slice();if(this.cur!=="all")f=f.filter(k=>k.platform===this.cur)
if(this.fs!=="all"){const a=this.fs==="active";f=f.filter(k=>k.isActive===a)}
const s=this;f.sort((a,b)=>{switch(s.sr){case"created-desc":return new Date(b.createdAt)-new Date(a.createdAt)
case"created-asc":return new Date(a.createdAt)-new Date(b.createdAt)
case"name-asc":return(a.serviceName||"").localeCompare(b.serviceName||"")
case"name-desc":return(b.serviceName||"").localeCompare(a.serviceName||"");default:return 0}});return f}
gk(){const f=this.fk();const g={};f.forEach(k=>{if(!g[k.platform])g[k.platform]=[];g[k.platform].push(k)});return g}
render(){const el=document.getElementById("keyContent");const g=this.gk();const ps=Object.keys(g);const ce=document.getElementById("keyCount")
if(ps.length===0){el.innerHTML='<div class="empty-state"><div class="ico">&#128273;</div><p>暂无API Key，点击右上角"新增Key"按钮添加</p></div>';ce.textContent="0";return}
let t=0;let h="";const s=this;ps.forEach(p=>{const ks=g[p];const c=s.col(p);t+=ks.length;
h+='<div class="section"><div class="section-header"><div class="ico" style="background:'+c+'">'+s.emo(p)+'</div><span class="name">'+p+'</span><span class="cnt">'+ks.length+'</span></div>'
+'<table class="key-table">';ks.forEach(k=>{h+='<tr><td class="name-cell">'+(k.serviceName||"")+'</td>'
+'<td><span class="status-badge '+(k.isActive?"active":"inactive")+'">'+(k.isActive?"有效":"无效")+'</span></td>'
+'<td class="key-cell">'+s.mask(k.apiKey)+'</td>'
+'<td class="desc-cell">'+(k.description||"")+'</td>'
+'<td class="date-cell">'+s.fmt(k.createdAt)+'</td>'
+'<td><div class="action-cell"><button class="action-btn copy" onclick="app.copy('+k.id+')" title="复制">&#128203;</button>'
+'<button class="action-btn edit" onclick="app.edit('+k.id+')" title="编辑">&#9998;</button>'
+'<button class="action-btn del" onclick="app.del('+k.id+')" title="删除">&#128465;</button></div></td></tr>'});
h+='</table></div>'});el.innerHTML=h;ce.textContent=t+" 条"}
stats(){document.getElementById("totalKeys").textContent=this.keys.length;document.getElementById("activeKeys").textContent=this.keys.filter(k=>k.isActive).length
const r=this.keys.reduce((l,k)=>new Date(k.createdAt)>new Date(l.createdAt)?k:l,this.keys[0]);document.getElementById("recentKey").textContent=r?r.serviceName:"-"
const s={};this.keys.forEach(k=>s[k.platform]=true);document.getElementById("platformCount").textContent=Object.keys(s).length}
mask(k){if(!k)return"";if(k.length<=8)return k;return k.substring(0,4)+"&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;"+k.substring(k.length-4)}
fmt(s){try{return new Date(s).toLocaleString("zh-CN",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"})}catch(e){return s}}
showAdd(){this.ed=false;document.getElementById("modalTitle").textContent="新增API Key";document.getElementById("submitBtn").textContent="添加"
document.getElementById("addForm").reset();document.getElementById("editId").value="";this.ref()
if(this.cur!=="all")document.getElementById("platform").value=this.cur;document.getElementById("addModal").classList.add("active")}
hideAdd(){document.getElementById("addModal").classList.remove("active");document.getElementById("addForm").reset();document.getElementById("editId").value="";this.ed=false}
async add(){const p=document.getElementById("platform").value;if(!p){this.msg("请选择平台","error");return}
const sn=document.getElementById("serviceName").value.trim();const ak=document.getElementById("apiKey").value.trim()
if(!sn||!ak){this.msg("请填写服务名和Key","error");return}
const nk={id:Math.max(...this.keys.map(k=>k.id).concat([0]))+1,platform:p,serviceName:sn,apiKey:ak,description:document.getElementById("description").value.trim(),isActive:document.getElementById("status").value==="active",createdAt:new Date().toISOString()}
this.keys.push(nk);if(this.plats.indexOf(p)<0)this.plats.push(p);await this.save();this.sidebar();this.render();this.stats();this.hideAdd();this.msg("添加成功","success")}
edit(id){const k=this.keys.find(k=>k.id===id);if(!k)return;this.ed=true;this.ref()
document.getElementById("editId").value=k.id;document.getElementById("modalTitle").textContent="编辑API Key";document.getElementById("submitBtn").textContent="更新"
document.getElementById("platform").value=k.platform;document.getElementById("serviceName").value=k.serviceName;document.getElementById("apiKey").value=k.apiKey
document.getElementById("description").value=k.description||"";document.getElementById("status").value=k.isActive?"active":"inactive";document.getElementById("addModal").classList.add("active")}
async upd(){const id=parseInt(document.getElementById("editId").value);const i=this.keys.findIndex(k=>k.id===id);if(i===-1)return
const p=document.getElementById("platform").value;if(!p){this.msg("请选择平台","error");return}
this.keys[i]={id:id,platform:p,serviceName:document.getElementById("serviceName").value.trim(),apiKey:document.getElementById("apiKey").value.trim(),description:document.getElementById("description").value.trim(),isActive:document.getElementById("status").value==="active",createdAt:this.keys[i].createdAt}
if(this.plats.indexOf(p)<0)this.plats.push(p);await this.save();this.sidebar();this.render();this.stats();this.hideAdd();this.msg("更新成功","success")}
async del(id){if(!confirm("确定删除这个Key吗?"))return;this.keys=this.keys.filter(k=>k.id!==id);await this.save();this.sidebar();this.render();this.stats();this.msg("已删除","success")}
copy(id){const k=this.keys.find(k=>k.id===id);if(!k)return;navigator.clipboard.writeText(k.apiKey).then(()=>this.msg("已复制","success"),()=>this.msg("复制失败","error"))}
async exportJson(){if(this.keys.length===0){this.msg("无数据可导出","error");return}
const d={exportedAt:new Date().toISOString(),platforms:this.plats,keys:this.keys};try{await ipcRenderer.invoke("save-file-dialog",{content:JSON.stringify(d,null,2),defaultName:"api-keys-"+new Date().toISOString().slice(0,10)+".json"});this.msg("导出成功","success")}catch(e){this.msg("导出失败","error")}}
msg(m,t){t=t||"success";const el=document.getElementById("toast");el.textContent=m;el.className="toast "+t;el.style.display="block";clearTimeout(this._t);this._t=setTimeout(function(){el.style.display="none"},3000)}}
const app=new App();
</script>
</body>
</html>'''

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)
print('index.html created successfully!')
