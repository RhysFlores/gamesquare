var GSZ={h:1,m:{}};
function gszInflate(src,outLen){var out=new Uint8Array(outLen),o=0,p=0,bb=0,bc=0;
function bit(){if(!bc){bb=src[p++];bc=8}var b=bb&1;bb>>=1;bc--;return b}
function bits(n){var v=0;for(var i=0;i<n;i++)v|=bit()<<i;return v}
function build(l){var c=new Uint16Array(16),s=new Uint16Array(l.length),f=new Uint16Array(16),i;for(i=0;i<l.length;i++)c[l[i]]++;c[0]=0;for(i=1;i<16;i++)f[i]=f[i-1]+c[i-1];for(i=0;i<l.length;i++)if(l[i])s[f[l[i]]++]=i;return{c:c,s:s}}
function dec(t){var code=0,first=0,idx=0;for(var len=1;len<16;len++){code|=bit();var n=t.c[len];if(code-n<first)return t.s[idx+(code-first)];idx+=n;first+=n;first<<=1;code<<=1}return-1}
var LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],CO=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
var last;do{last=bit();var type=bits(2);if(type===0){bc=0;var len=src[p]|src[p+1]<<8;p+=4;out.set(src.subarray(p,p+len),o);p+=len;o+=len;continue}
var lt,dt,i;if(type===1){var l=new Uint8Array(288);for(i=0;i<144;i++)l[i]=8;for(;i<256;i++)l[i]=9;for(;i<280;i++)l[i]=7;for(;i<288;i++)l[i]=8;lt=build(l);var d=new Uint8Array(30).fill(5);dt=build(d)}
else{var hl=bits(5)+257,hd=bits(5)+1,hc=bits(4)+4,cl=new Uint8Array(19);for(i=0;i<hc;i++)cl[CO[i]]=bits(3);var ct=build(cl),ls=new Uint8Array(hl+hd);for(i=0;i<hl+hd;){var s=dec(ct);if(s<16)ls[i++]=s;else{var r=0,v=0;if(s===16){v=ls[i-1];r=3+bits(2)}else if(s===17)r=3+bits(3);else r=11+bits(7);while(r--)ls[i++]=v}}lt=build(ls.subarray(0,hl));dt=build(ls.subarray(hl))}
for(;;){var sym=dec(lt);if(sym<256)out[o++]=sym;else if(sym===256)break;else{sym-=257;var n=LB[sym]+bits(LE[sym]),ds=dec(dt),dist=DB[ds]+bits(DE[ds]);while(n--){out[o]=out[o-dist];o++}}}}while(!last);return out}
function gszOpen(bytes){var v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),e=bytes.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)return 0;var n=v.getUint16(e+10,true),at=v.getUint32(e+16,true),list=[];for(var i=0;i<n;i++){var nl=v.getUint16(at+28,true),name=new TextDecoder().decode(bytes.subarray(at+46,at+46+nl)),off=v.getUint32(at+42,true),ds=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);list.push({name:name,method:v.getUint16(at+10,true),crc:v.getUint32(at+16,true),csize:v.getUint32(at+20,true),size:v.getUint32(at+24,true),start:ds});at+=46+nl+v.getUint16(at+30,true)+v.getUint16(at+32,true)}var h=GSZ.h++;GSZ.m[h]={bytes:bytes,list:list};return h}
function gszFile(za,i){var z=GSZ.m[za],e=z&&z.list[i];if(!e)return 0;var raw=z.bytes.subarray(e.start,e.start+e.csize),data=e.method===8?gszInflate(raw,e.size):e.method===0?raw.slice():null;if(!data)return 0;var h=GSZ.h++;GSZ.m[h]={data:data,pos:0};return h}
function gszStat(za,i,st){var z=GSZ.m[za],e=z&&z.list[i];if(!e||!st)return-1;if(!e.np){e.np=_malloc(e.name.length*3+1);stringToUTF8(e.name,e.np,e.name.length*3+1)}var v=new DataView(HEAPU8.buffer);for(var k=0;k<64;k++)HEAPU8[st+k]=0;v.setBigUint64(st,BigInt(0xff),true);v.setUint32(st+8,e.np,true);v.setBigUint64(st+16,BigInt(i),true);v.setBigUint64(st+24,BigInt(e.size),true);v.setBigUint64(st+32,BigInt(e.csize),true);v.setUint32(st+48,e.crc,true);v.setUint16(st+52,e.method,true);return 0}
function gszIndex(za,np){var z=GSZ.m[za],n=UTF8ToString(np);return z?z.list.findIndex(function(e){return e.name===n}):-1}
function _zip_source_buffer_create(ptr,len,freep,err){var n=Number(len);var h=GSZ.h++;GSZ.m[h]={src:HEAPU8.slice(ptr,ptr+n)};return h}
function _zip_source_filep_create(){return 0}
function _zip_source_free(s){delete GSZ.m[s]}
function _zip_open_from_source(s,flags,err){var x=GSZ.m[s];return x&&x.src?gszOpen(x.src):0}
function _zip_get_num_entries(za,flags){var z=GSZ.m[za];return BigInt(z?z.list.length:-1)}
function _zip_fopen_index(za,i,flags){return gszFile(za,Number(i))}
function _zip_fopen(za,np,flags){var i=gszIndex(za,np);return i<0?0:gszFile(za,i)}
function _zip_stat_index(za,i,flags,st){return gszStat(za,Number(i),st)}
function _zip_stat(za,np,flags,st){var i=gszIndex(za,np);return i<0?-1:gszStat(za,i,st)}
function _zip_fread(f,buf,nb){var x=GSZ.m[f];if(!x)return BigInt(-1);var n=Math.min(Number(nb),x.data.length-x.pos);HEAPU8.set(x.data.subarray(x.pos,x.pos+n),buf);x.pos+=n;return BigInt(n)}
function _zip_fclose(f){delete GSZ.m[f];return 0}
function _zip_close(za){delete GSZ.m[za];return 0}
