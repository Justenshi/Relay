using System;
using System.IO;
using System.Collections.Generic;
using System.Windows.Forms;
using NAudio.CoreAudioApi;

sealed partial class NativeWindow {
 Timer soundClock;
 float? master;
 string marker;
 HashSet<string> knownSessions=new HashSet<string>();
 DateTime lastRestart;
 void TrackRoom(string home){
  var core=web.CoreWebView2;
  marker=Path.Combine(home,"room.active");
  bool recover=File.Exists(marker);
  try{File.WriteAllText(marker,"active");}catch{marker=null;}
  FormClosed+=delegate{if(soundClock!=null)soundClock.Dispose();try{if(marker!=null)File.Delete(marker);}catch{}};
  core.ProcessFailed+=(s,e)=>{
   if(e.ProcessFailedKind.ToString()!="RenderProcessExited"||IsDisposed||DateTime.UtcNow-lastRestart<TimeSpan.FromMinutes(1))return;
   lastRestart=DateTime.UtcNow;
   try{core.Reload();}catch{}
  };
  soundClock=new Timer{Interval=600};
  soundClock.Tick+=delegate{ScanSound(false);};
  soundClock.Start();
  if(recover)core.NavigationCompleted+=delegate{if(recover){recover=false;ReplyMedia(new {recoverRoom=true});}};
 }
 void SetMaster(string value){
  int level;
  if(!int.TryParse(value,out level)||level<0||level>100)return;
  master=level/100f;ScanSound(true);
 }
 void ScanSound(bool update){
  if(IsDisposed||env==null||web.IsDisposed)return;
  try{
   var ids=new HashSet<uint>();
   foreach(var proc in env.GetProcessInfos())ids.Add((uint)proc.ProcessId);
   ids.Add((uint)System.Diagnostics.Process.GetCurrentProcess().Id);
   var current=new HashSet<string>();
   int count=0;float highest=0,peak=0;
   using(var devices=new MMDeviceEnumerator()){
    foreach(var device in devices.EnumerateAudioEndPoints(DataFlow.Render,DeviceState.Active)){
     using(device){
      var sessions=device.AudioSessionManager.Sessions;
      for(int i=0;i<sessions.Count;i++){
       using(var session=sessions[i]){
        if(!ids.Contains(session.GetProcessID))continue;
        string key=session.GetSessionInstanceIdentifier;
        current.Add(key);
        if(!knownSessions.Contains(key)){
         try{session.DisplayName="Relay";session.IconPath=Application.ExecutablePath+",0";}catch{}
        }
        var mixer=session.SimpleAudioVolume;
        try{if(!mixer.Mute)peak=Math.Max(peak,session.AudioMeterInformation.MasterPeakValue);}catch{}
        if(master.HasValue&&(update||!knownSessions.Contains(key)))mixer.Volume=master.Value;
        highest=Math.Max(highest,mixer.Volume);count++;
       }
      }
     }
    }
   }
   knownSessions=current;
   if(count>0)master=highest;
   ReplyMedia(new {roomPeak=peak,soundSessions=count,masterLevel=master.HasValue?(int)Math.Round(master.Value*100):-1});
  }catch(Exception){if(!IsDisposed)try{ReplyMedia(new {soundSessions=-1});}catch{}}
 }
}
