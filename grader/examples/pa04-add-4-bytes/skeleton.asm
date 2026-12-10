; PA04: Add four bytes
; Add the bytes at 4000H..4003H and store the sum at 4004H.
        ORG     0200H

        ; your code here

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
