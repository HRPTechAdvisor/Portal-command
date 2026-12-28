"""Small dependency-free assembler for the verified scalar subset of engine/tactics.wat.
This is not a general-purpose WAT compiler. Unsupported instructions fail closed."""
import re, struct, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
source=(root/'engine/tactics.wat').read_text()
ops={'f64.add':0xa0,'f64.sub':0xa1,'f64.mul':0xa2,'f64.min':0xa4,'f64.max':0xa5,'f64.lt':0x63}
types={'f64':0x7c,'i32':0x7f}
def leb(n):
    if n<0: raise ValueError(n)
    b=bytearray()
    while n>=128: b.append((n&127)|128); n>>=7
    b.append(n)
    return bytes(b)
def vec(arr):return leb(len(arr))+b''.join(arr)
def section(n,data):return bytes([n])+leb(len(data))+data
def name(s):
    b=s.encode();return leb(len(b))+b
pattern=r'\(func\s+\(export "([a-z_]+)"\)\s+\(param ([a-z0-9 ]+)\)\s+\(result ([a-z0-9]+)\)\s+([^()]+)\)'
matches=list(re.finditer(pattern,source))
assert re.sub(pattern,'',source).strip()=='(module\n  \n  \n)' or re.sub(r'\s+','',re.sub(pattern,'',source))=='(module)'
assert matches
signatures=[];functions=[];exports=[];bodies=[]
for i,match in enumerate(matches):
    export,params,result,body=match.groups()
    params=params.split()
    signatures.append(b'\x60'+vec([bytes([types[t]]) for t in params])+vec([bytes([types[result]])]))
    functions.append(leb(i));exports.append(name(export)+b'\x00'+leb(i))
    toks=iter(body.split());code=bytearray(b'\x00')
    for op in toks:
        if op=='local.get':
            idx=int(next(toks));assert 0<=idx<len(params)
            code+=b'\x20'+leb(idx)
        elif op=='f64.const':code+=b'\x44'+struct.pack('<d',float(next(toks)))
        elif op in ops:code.append(ops[op])
        else:raise ValueError(f'Unsupported WAT instruction: {op}')
    code.append(0x0b)
    bodies.append(leb(len(code))+code)
binary=b'\x00asm\x01\x00\x00\x00'+section(1,vec(signatures))+section(3,vec(functions))+section(7,vec(exports))+section(10,vec(bodies))
target=root/'dist/tactics.wasm'
if '--check' in sys.argv:assert target.read_bytes()==binary,'WASM artifact is stale'
else:target.write_bytes(binary)
print(f'WebAssembly kernel: {len(binary)} bytes, {len(exports)} exports.')
