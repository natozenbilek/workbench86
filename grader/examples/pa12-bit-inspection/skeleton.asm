; PA12: Any of bits 0-3 of the byte at 1200H clear: 0F0H at 1300H; all set: 77H.
        ORG     0300H

        ; your code here

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
