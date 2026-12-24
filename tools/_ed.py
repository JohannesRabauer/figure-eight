import sys
def edit(f,pairs):
    s=open(f,encoding='utf8').read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a)
        s=s.replace(a,b)
    open(f,'w',encoding='utf8',newline='\n').write(s)
