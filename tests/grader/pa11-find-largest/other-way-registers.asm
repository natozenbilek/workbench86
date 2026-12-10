; PA11, right another way: BX points at the first word and the others are
; reached as BX+100H, BX+200H, BX+300H. DX keeps the largest so far, CX
; holds the word it is compared with, and the copy is skipped with JBE.
        ORG     0500H

        MOV     BX,2500H
        MOV     DX,[BX]
        MOV     CX,[BX+100H]
        CMP     CX,DX
        JBE     NEXT            ; not larger: keep DX
        MOV     DX,CX
NEXT:   MOV     CX,[BX+200H]
        CMP     CX,DX
        JBE     SAVE
        MOV     DX,CX
SAVE:   MOV     [BX+300H],DX

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
