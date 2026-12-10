; PA09: Copy the 0-terminated string at 1000H to 2000H, with its 0 byte.
        ORG     0200H

        ; your code here

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
