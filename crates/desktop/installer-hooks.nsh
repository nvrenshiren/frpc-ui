; Tauri removes the value named after the product. The autostart plugin
; deliberately keeps the earlier name so existing preferences still work.
!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $UpdateMode <> 1
    Push $0
    ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "frpc-ui"
    ${If} $0 == '$INSTDIR\${MAINBINARYNAME}.exe --autostart'
    ${OrIf} $0 == '"$INSTDIR\${MAINBINARYNAME}.exe" --autostart'
      DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "frpc-ui"
    ${EndIf}
    Pop $0
  ${EndIf}
!macroend
