function gsePh(e,i,o){var v=new DataView(HEAPU8.buffer),f=v.getUint32(e,true),ph=f+v.getUint32(f+28,true)+i*v.getUint16(f+42,true);return v.getUint32(ph+o,true)}
function _elf_newFile(file,size,res){if(HEAPU8[file]!==0x7f||HEAPU8[file+1]!==0x45||HEAPU8[file+4]!==1)return-1;var v=new DataView(HEAPU8.buffer);v.setUint32(res,file,true);v.setUint32(res+4,size,true);HEAPU8[res+8]=1;return 0}
function _elf_getNumProgramHeaders(e){var v=new DataView(HEAPU8.buffer);return v.getUint16(v.getUint32(e,true)+44,true)}
function _elf_getProgramHeaderType(e,i){return gsePh(e,i,0)}
function _elf_getProgramHeaderOffset(e,i){return gsePh(e,i,4)}
function _elf_getProgramHeaderVaddr(e,i){return gsePh(e,i,8)}
function _elf_getProgramHeaderFileSize(e,i){return gsePh(e,i,16)}
function _elf_getProgramHeaderMemorySize(e,i){return gsePh(e,i,20)}
