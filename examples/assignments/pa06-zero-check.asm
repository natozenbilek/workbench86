; PA06: Zero check
; Tests the word at 1200H: 33H goes to 2100H if it is zero,
; 55H if it is not.
        ORG     0200H

        MOV     AX,[1200H]      ; both bytes: 1200H and 1201H
        MOV     DL,55H          ; the answer for a word that is not zero
        CMP     AX,0000H
        JNE     STORE           ; not zero: keep 55H
        MOV     DL,33H          ; zero: change the answer to 33H
STORE:  MOV     [2100H],DL      ; one byte

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
