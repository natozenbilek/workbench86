; PA09, right another way: the string instructions. CLD makes SI and DI
; go up, and STOSB writes to ES:DI, so ES is made equal to DS first.
        ORG     0200H

        CLD
        MOV     AX,DS
        MOV     ES,AX
        MOV     SI,1000H
        MOV     DI,2000H
COPY:   LODSB                   ; AL = [SI], SI + 1
        STOSB                   ; [DI] = AL, DI + 1
        OR      AL,AL           ; was it the 0?
        JNZ     COPY

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
