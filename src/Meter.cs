using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Globalization;

using System.Text.RegularExpressions;
static class Meter {
 public static int root;

 static int host=Process.GetCurrentProcess().Id;
 static long prev;
 static Dictionary<int,long> cpu=new Dictionary<int,long>();
 static IntPtr query, counter;
 static string cached="";
 static CultureInfo ci=CultureInfo.InvariantCulture;
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]
 struct Entry {
 public uint size,usage,pid; public UIntPtr heap;public uint module,threads,parent;public int priority;public uint flags;
 [MarshalAs(UnmanagedType.ByValTStr, SizeConst=260)]public string name;
 }
 [DllImport("kernel32")] static extern IntPtr CreateToolhelp32Snapshot(uint flags,uint pid);
 [DllImport("kernel32")] static extern bool CloseHandle(IntPtr h);
 [DllImport("kernel32")] static extern bool Process32FirstW(IntPtr h,ref Entry e);
 [DllImport("kernel32")] static extern bool Process32NextW(IntPtr h,ref Entry e);
 [DllImport("pdh.dll")] static extern uint PdhOpenQueryW(IntPtr a,IntPtr b,out IntPtr q);
 [DllImport("pdh.dll",CharSet=CharSet.Unicode)] static extern uint PdhAddEnglishCounterW(IntPtr q,string path,IntPtr b,out IntPtr c);
 [DllImport("pdh.dll")] static extern uint PdhCollectQueryData(IntPtr q);
 [DllImport("pdh.dll")] static extern uint PdhGetFormattedCounterArrayW(IntPtr c,uint fmt,ref uint size,ref uint count,IntPtr data);
 [StructLayout(LayoutKind.Sequential)]struct Value{public uint status;public double number;}
 [StructLayout(LayoutKind.Sequential)]struct Item{public IntPtr name;public Value value;}
 static Regex pattern=new Regex(@"^pid_(\d+)_(.+?)_engtype_",RegexOptions.IgnoreCase);
 static string GPU(HashSet<int> ids){
 try{
 if(query==IntPtr.Zero){
 if(PdhOpenQueryW(IntPtr.Zero,IntPtr.Zero,out query)!=0||PdhAddEnglishCounterW(query,@"\GPU Engine(*)\Utilization Percentage",IntPtr.Zero,out counter)!=0)return "null";
 }
 if(counter==IntPtr.Zero||PdhCollectQueryData(query)!=0||prev==0)return "null";
 uint size=0,count=0;
 PdhGetFormattedCounterArrayW(counter,512,ref size,ref count,IntPtr.Zero);
 if(size==0||size>32000000)return "null";
 IntPtr buf=Marshal.AllocHGlobal((int)size);
 try{
 if(PdhGetFormattedCounterArrayW(counter,512,ref size,ref count,buf)!=0)return "null";
 Dictionary<string,double> engines=new Dictionary<string,double>();double peak=0;
 int stride=Marshal.SizeOf(typeof(Item));
 for(int i=0;i<count;i++){
 var item=(Item)Marshal.PtrToStructure(IntPtr.Add(buf,stride*i),typeof(Item));
 if(item.value.status>1||Double.IsNaN(item.value.number))continue;
 Match m=pattern.Match(Marshal.PtrToStringUni(item.name));
 if(!m.Success||!ids.Contains(int.Parse(m.Groups[1].Value)))continue;
 string key=m.Groups[2].Value;double sum;engines.TryGetValue(key,out sum);
 engines[key]=sum+item.value.number;peak=Math.Max(peak,engines[key]);}
 return engines.Count==0?"null":Math.Min(100,peak).ToString("F1",ci);
 }finally{Marshal.FreeHGlobal(buf);}
 }catch{return "null";}
 }

 static HashSet<int> Processes(){
 var children=new Dictionary<int,int>();
 IntPtr h=CreateToolhelp32Snapshot(2,0);
 try{Entry e=new Entry(); e.size=(uint)Marshal.SizeOf(e);
 if(Process32FirstW(h,ref e))do{if(String.Equals(e.name,"msedgewebview2.exe",StringComparison.OrdinalIgnoreCase)||String.Equals(e.name,"msedge.exe",StringComparison.OrdinalIgnoreCase))children[(int)e.pid]=(int)e.parent;}while(Process32NextW(h,ref e));
 }finally{CloseHandle(h);}
 var ids=new HashSet<int>();ids.Add(host);
 if(!children.ContainsKey(root))return ids;
 ids.Add(root);bool changed;
 do{changed=false;foreach(var e in children)if(e.Value!=host&&ids.Contains(e.Value))changed|=ids.Add(e.Key);}while(changed);
 return ids;
 }
 public static string Read(){
 lock(cpuLock){
 long now=Stopwatch.GetTimestamp();
 if(prev!=0&&now-prev<Stopwatch.Frequency)return cached;
 var ids=Processes();var next=new Dictionary<int,long>();long used=0,bytes=0;
 foreach(int pid in ids)try{using(var p=Process.GetProcessById(pid)){
 long t=p.TotalProcessorTime.Ticks,old;
 if(cpu.TryGetValue(pid,out old))used+=Math.Max(0,t-old);
 next[pid]=t;bytes+=p.WorkingSet64;
 }}catch{}
 string gpu=GPU(ids);
 double percent=used/100000.0*Stopwatch.Frequency/(now-prev)/Environment.ProcessorCount;
 cached=next.Count<2?"{}":"{\"ram\":"+(bytes/1048576)+",\"cpu\":"+(prev==0?"null":Math.Min(100,percent).ToString("F1",ci))+",\"gpu\":"+gpu+",\"processes\":"+next.Count+"}";
 prev=now;cpu=next;return cached;
 }}
 static object cpuLock=new object();
}

